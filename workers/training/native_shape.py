"""Checkpointed training and paired-mesh evaluation using the pinned 3D trainer."""
import json
import os
from pathlib import Path
import shutil
import sys
import tempfile
from uuid import uuid4

from native_bridge import NativeBudgetExceeded, budget_expired, geometry_score, json_lines, run


def train_shape(job, entry, api, device, update, stopped):
    from huggingface_hub import hf_hub_download
    cfg = job["config"]
    old = dict(job.get("metrics") or {})
    root = Path(entry["root"])
    condition = entry.get("condition", "text")
    effective = device.type if device.type in ("cpu", "cuda") else "cpu"
    cycle = job["cycle"]
    output = cfg["output"]
    token = os.environ["HF_TOKEN"]

    def persist():
        return update({"cycle": cycle, "metrics": old, "error": None})

    def upload(path, suffix):
        key = f"runs/{job['id']}/{uuid4().hex}/{suffix}"
        api.upload_file(path_or_fileobj=str(path), path_in_repo=key, repo_id=output, repo_type="model")
        return key

    def download(key, destination):
        cached = hf_hub_download(output, key, token=token)
        shutil.copyfile(cached, destination)

    with tempfile.TemporaryDirectory() as folder:
        tmp = Path(folder)
        candidate = tmp / "student.pt"
        best = candidate.with_suffix(".pt.best")
        if old.get("nativeResume"):
            download(old["nativeResume"], candidate)
            if not old.get("checkpoint"):
                raise ValueError("Checkpoint selecionado ausente")
            download(old["checkpoint"], best)
        while cfg["cycles"] is None or cycle < cfg["cycles"]:
            if stopped():
                return
            if budget_expired():
                raise NativeBudgetExceeded()
            offset = int(old.get("nativeCycleOffset", 0))
            if not 0 <= offset <= cfg["samples"]:
                raise ValueError("Cursor de treino inválido")
            if offset < cfg["samples"]:
                # Bound lost work if the runner is interrupted during a subprocess.
                chunk = min(100, cfg["samples"] - offset)
                total = int(old.get("nativeSteps", 0)) + chunk
                command = [sys.executable, str(root / "workers/shape/train.py"), entry["prepared"],
                           "--cache", entry["cache"], "--output", str(candidate),
                           "--device", effective, "--mode", condition, "--steps", str(total),
                           "--validate-every", str(chunk), "--lr", str(cfg["learningRate"]),
                           "--prompt-variants"]
                if candidate.exists():
                    command.append("--resume")
                else:
                    command.extend(["--initialize-from", entry["initial"]])
                log = tmp / "train.log"
                run(command, root, os.environ.copy(), log, stopped)
                scores = [r["best"] for r in json_lines(log) if "best" in r and "validation_loss" in r]
                if not scores or not candidate.is_file() or not best.is_file():
                    raise ValueError("Treinador não produziu checkpoints de validação")
                # Publish both before advancing the durable cursor.
                resume_key = upload(candidate, "student.pt")
                best_key = upload(best, "student.pt.best")
                old.update(nativeResume=resume_key, checkpoint=best_key, nativeValidation=min(scores),
                           nativeSteps=total, nativeCycleOffset=offset + chunk,
                           effectiveDevice=effective, mode="native")
                if not persist():
                    return
                continue

            # Evaluate only the selected checkpoint against paired reference meshes.
            # Each evaluation chunk is durable and uses the same checkpoint and seed.
            evaluated = int(old.get("nativeEvalOffset", 0))
            if evaluated < cfg["testSamples"]:
                count = min(5, cfg["testSamples"] - evaluated)
                report = tmp / "benchmark.jsonl"
                run([sys.executable, str(Path(__file__).with_name("shape_evaluate.py")),
                     "--root", str(root), "--manifest", entry["manifest"], "--cache", entry["cache"],
                     "--checkpoint", str(best), "--output", str(report), "--device", effective,
                     "--condition", condition, "--offset", str(evaluated), "--limit", str(count)],
                    root, os.environ.copy(), tmp / "benchmark.log", stopped)
                score, rows = geometry_score(report)
                expected = count * (2 if condition == "text" else 1)
                if rows != expected:
                    raise ValueError("Referências de teste 3D insuficientes")
                old.update(nativeEvalOffset=evaluated + count,
                           nativeEvalSum=float(old.get("nativeEvalSum", 0)) + score * rows,
                           nativeEvalCount=int(old.get("nativeEvalCount", 0)) + rows)
                if not persist():
                    return
                continue
            count = int(old.get("nativeEvalCount", 0))
            if not count:
                raise ValueError("Avaliação 3D vazia")
            score = float(old["nativeEvalSum"]) / count
            cycle += 1
            old.update(similarity=score, metric="geometry-mean-f-score", evaluationSamples=count,
                       nativeCycleOffset=0, nativeEvalOffset=0, nativeEvalSum=0, nativeEvalCount=0)
            if not persist():
                return
            if score >= cfg["target"]:
                update({"status": "completed", "lease_id": None, "lease_until": None})
                return
        update({"status": "failed", "error": "Limite de ciclos atingido antes da meta",
                "lease_id": None, "lease_until": None})
