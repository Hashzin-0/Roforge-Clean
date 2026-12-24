"""Run explicitly installed, trusted native trainers. No shell or remote code execution."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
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


def run(command, cwd, env, log_path, stopped):
    with open(log_path, "w", encoding="utf-8") as out:
        process = subprocess.Popen(command, cwd=cwd, env=env, stdout=out, stderr=subprocess.STDOUT)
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
    return 100 * sum(float(row["f_score"]) for row in rows) / len(rows), len(rows)


def execute_native(job, api, device, update, stopped):
    from huggingface_hub import hf_hub_download
    cfg = job["config"]
    entry = registry_entry(cfg)
    revision = entry["revision"]
    api.dataset_info(cfg["dataset"], revision=revision)
    old = job.get("metrics") or {}
    if old.get("datasetRevision", revision) != revision:
        raise ValueError("A revisão do dataset mudou durante a execução")
    if old.get("mode", "native") != "native":
        raise ValueError("Checkpoint de outro modo")
    if not update({"metrics": {**old, "datasetRevision": revision, "mode": "native"}}):
        return
    root = required_path(entry, "root", directory=True)
    env = os.environ.copy()
    cfg_device = "cpu" if cfg["engine"] == "audio" else device.type
    if cfg["engine"] == "3d" and cfg_device not in ("cpu", "cuda"):
        cfg_device = "cpu"  # Native benchmark currently accepts CPU/CUDA.
    if cfg["engine"] == "3d":
        from native_shape import train_shape
        return train_shape(job, entry, api, device, update, stopped)
    cycle = job["cycle"]
    while cfg["cycles"] is None or cycle < cfg["cycles"]:
        if stopped():
            return
        with tempfile.TemporaryDirectory() as temp:
            tmp = Path(temp)
            previous = old.get("nativeResume")
            if cfg["engine"] == "audio":
                if cfg["samples"] != 100000 or cfg["testSamples"] != 50000 or cfg["batch"] != 256 or cfg["learningRate"] > .01:
                    raise ValueError("Áudio nativo exige 100000 amostras, lote 256 e taxa até 0,01")
                script = root / "scripts/audio/refine-prompt-texture.py"
                metadata = required_path(entry, "metadata")
                if digest(metadata) != entry.get("metadataSha256"):
                    raise ValueError("Hash dos metadados de áudio divergente")
                initial = Path(hf_hub_download(cfg["output"], previous, token=os.environ["HF_TOKEN"])) if previous else required_path(entry, "initial")
                candidate = tmp / "audio.json"
                report = tmp / "report.json"
                command = [sys.executable, str(script), "--workdir", str(required_path(entry, "workdir", True)),
                           "--metadata", str(metadata), "--initial", str(initial),
                           "--output", str(candidate), "--report", str(report), "--rounds", "1",
                           "--epochs-per-round", "1", "--learning-rate", str(cfg["learningRate"])]
                run(command, root, env, tmp / "train.log", stopped)
                result = json.loads(report.read_text())
                test = result["refinedFinalTest"]
                score = 100 * test["exactAt1eMinus4"] / test["prompts"]
                validation = min([result["initialValidationPredictionMse"]] +
                                 [r["validationPredictionMse"] for r in result["rounds"]])
                count = test["prompts"]
                artifact = candidate
                resume = candidate
                metric = "audio-exact-waveform-tolerance-1e-4"
            else:
                if cfg["batch"] != 1:
                    raise ValueError("3D nativo exige lote 1")
                script = root / "workers/shape/train.py"
                benchmark = root / "workers/shape/benchmark.py"
                if not script.is_file() or not benchmark.is_file() or not (root / "workers/shape/dataset.py").is_file():
                    raise ValueError("Runtime 3D incompleto")
                prepared = required_path(entry, "prepared", True)
                manifest = required_path(entry, "manifest")
                if digest(manifest) != entry.get("manifestSha256"):
                    raise ValueError("Hash do manifesto 3D divergente")
                cache = required_path(entry, "cache", True)
                condition = entry.get("condition", "text")
                if condition not in ("text", "image"):
                    raise ValueError("Condição 3D inválida")
                candidate = tmp / "student.pt"
                steps = int(old.get("nativeSteps", 0)) + cfg["samples"]
                command = [sys.executable, str(script), str(prepared), "--cache", str(cache),
                           "--output", str(candidate), "--device", cfg_device, "--mode", condition,
                           "--steps", str(steps), "--validate-every", str(min(100, cfg["samples"])),
                           "--lr", str(cfg["learningRate"]), "--prompt-variants"]
                if previous:
                    import shutil
                    shutil.copyfile(hf_hub_download(cfg["output"], previous, token=os.environ["HF_TOKEN"]), candidate)
                    best_key = old.get("checkpoint")
                    if not best_key:
                        raise ValueError("Checkpoint selecionado ausente para retomada")
                    shutil.copyfile(hf_hub_download(cfg["output"], best_key, token=os.environ["HF_TOKEN"]),
                                    candidate.with_suffix(".pt.best"))
                    command.append("--resume")
                else:
                    command.extend(["--initialize-from", str(required_path(entry, "initial"))])
                run(command, root, env, tmp / "train.log", stopped)
                losses = [r["best"] for r in json_lines(tmp / "train.log") if "best" in r and "validation_loss" in r]
                if not losses:
                    raise ValueError("Treino 3D não informou validação")
                validation = min(losses)
                artifact = candidate.with_suffix(".pt.best")
                if not artifact.is_file():
                    raise ValueError("Checkpoint 3D ausente")
                out = tmp / "benchmark.jsonl"
                evaluator = Path(__file__).with_name("shape_evaluate.py")
                run([sys.executable, str(evaluator), "--root", str(root), "--manifest", str(manifest),
                     "--cache", str(cache), "--checkpoint", str(artifact), "--output", str(out),
                     "--device", cfg_device, "--condition", condition,
                     "--limit", str(cfg["testSamples"])], root, env, tmp / "benchmark.log", stopped)
                score, count = geometry_score(out)
                expected = cfg["testSamples"] * (2 if condition == "text" else 1)
                if count != expected:
                    raise ValueError("Quantidade de referências de teste 3D insuficiente")
                resume = candidate
                metric = "geometry-mean-f-score"
            if not 0 <= score <= 100 or not (0 <= validation < float("inf")):
                raise ValueError("Métricas inválidas")
            improved = "nativeValidation" not in old or validation < old["nativeValidation"]
            prefix = f"runs/{job['id']}/{job['lease_id']}/cycle-{cycle+1}"
            if improved:
                artifact_key = prefix + ("/audio.json" if cfg["engine"] == "audio" else "/student.pt.best")
                api.upload_file(path_or_fileobj=str(artifact), path_in_repo=artifact_key, repo_id=cfg["output"], repo_type="model")
                old.update(checkpoint=artifact_key, nativeValidation=validation, similarity=score)
            # Continue optimizer progress even if the best validation checkpoint did not improve.
            if cfg["engine"] == "3d":
                resume_key = prefix + "/student.pt"
                api.upload_file(path_or_fileobj=str(resume), path_in_repo=resume_key, repo_id=cfg["output"], repo_type="model")
                old.update(nativeResume=resume_key, nativeSteps=int(old.get("nativeSteps", 0))+cfg["samples"])
            else:
                old["nativeResume"] = old["checkpoint"]
            old.update(mode="native", datasetRevision=revision, effectiveDevice=cfg_device, metric=metric, candidateValidation=validation,
                       candidateSimilarity=score, evaluationSamples=count, accepted=improved)
            cycle += 1
            if not update({"cycle": cycle, "metrics": old}):
                return
            if improved and score >= cfg["target"]:
                update({"status": "completed", "lease_id": None, "lease_until": None})
                return
    update({"status": "failed", "error": "Limite de ciclos atingido antes da meta",
            "lease_id": None, "lease_until": None})

