"""Checkpointed native training with sealed validation and independent final test."""
import os
from pathlib import Path
import shutil
import sys
import tempfile
from uuid import uuid4

from native_bridge import NativeBudgetExceeded, budget_expired, digest, geometry_score, json_lines, run
from native_stage import load_final_test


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
        return update({"cycle": cycle, "metrics": dict(old), "error": None})

    def upload(path, suffix):
        key = f"runs/{job['id']}/{uuid4().hex}/{suffix}"
        api.upload_file(path_or_fileobj=str(path), path_in_repo=key, repo_id=output, repo_type="model")
        return key

    def download(key, destination):
        shutil.copyfile(hf_hub_download(output, key, token=token), destination)

    with tempfile.TemporaryDirectory() as folder:
        tmp = Path(folder)
        candidate = tmp / "student.pt"
        best = candidate.with_suffix(".pt.best")
        if old.get("nativeResume"):
            if not old.get("checkpoint"):
                raise ValueError("Checkpoint selecionado ausente")
            download(old["nativeResume"], candidate)
            download(old["checkpoint"], best)
        final_manifest = None
        while True:
            if stopped():
                return
            if budget_expired():
                raise NativeBudgetExceeded()
            split = old.get("nativeEvalPhase", "validation")
            if split not in ("validation", "test"):
                raise ValueError("Fase de avaliação inválida")
            if split == "validation" and cfg["cycles"] is not None and cycle >= cfg["cycles"]:
                update({"status": "failed", "error": "Limite de ciclos atingido antes da meta",
                        "lease_id": None, "lease_until": None})
                return
            offset = int(old.get("nativeCycleOffset", 0))
            if not 0 <= offset <= cfg["samples"]:
                raise ValueError("Cursor de treino inválido")
            if split == "validation" and offset < cfg["samples"]:
                chunk = min(100, cfg["samples"] - offset)
                total = int(old.get("nativeSteps", 0)) + chunk
                command = [sys.executable, str(root / "workers/shape/train.py"), entry["prepared"],
                           "--cache", entry["cache"], "--output", str(candidate),
                           "--device", effective, "--mode", condition, "--steps", str(total),
                           "--validate-every", str(chunk), "--lr", str(cfg["learningRate"]), "--prompt-variants"]
                command += ["--resume"] if candidate.exists() else ["--initialize-from", entry["initial"]]
                log = tmp / "train.log"
                run(command, root, log, stopped)
                scores = [r["best"] for r in json_lines(log) if "best" in r and "validation_loss" in r]
                if not scores or not candidate.is_file() or not best.is_file():
                    raise ValueError("Treinador não produziu checkpoints de validação")
                best_digest = digest(best)
                best_key = old.get("checkpoint") if old.get("checkpointSha256") == best_digest else None
                if not best_key:
                    best_key = upload(best, "student.pt.best")
                old.update(nativeResume=upload(candidate, "student.pt"),
                           checkpoint=best_key, checkpointSha256=best_digest, nativeValidation=min(scores),
                           nativeSteps=total, nativeCycleOffset=offset + chunk,
                           effectiveDevice=effective, mode="native")
                if not persist():
                    return
                continue

            if not best.is_file():
                raise ValueError("Não há checkpoint selecionado para avaliar")
            if split == "test" and (old.get("finalCandidate") != old.get("checkpoint")
                                    or digest(best) != old.get("checkpointSha256")):
                raise ValueError("Snapshot de teste não corresponde ao candidato aprovado na validação")
            limit = cfg["testSamples"] if split == "test" else cfg["validationSamples"]
            evaluated = int(old.get("nativeEvalOffset", 0))
            if not 0 <= evaluated <= limit:
                raise ValueError("Cursor de avaliação inválido")
            if evaluated < limit:
                count = min(5, limit - evaluated)
                if split == "test" and final_manifest is None:
                    final_manifest = load_final_test(cfg, entry, tmp, token)
                manifest = final_manifest if split == "test" else entry["manifest"]
                report = tmp / "benchmark.jsonl"
                run([sys.executable, str(Path(__file__).with_name("shape_evaluate.py")),
                     "--root", str(root), "--manifest", str(manifest), "--split", split,
                     "--cache", entry["cache"], "--checkpoint", str(best), "--output", str(report),
                     "--device", effective, "--condition", condition,
                     "--offset", str(evaluated), "--limit", str(count)],
                    root, tmp / "benchmark.log", stopped)
                score, rows = geometry_score(report)
                if rows != count * (2 if condition == "text" else 1):
                    raise ValueError("Referências de avaliação 3D insuficientes")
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
            if split == "test":
                passed = score >= cfg["target"]
                old.update(testSimilarity=score, testSamples=count)
                update({"status": "completed" if passed else "failed", "metrics": old,
                        "error": None if passed else "Teste independente abaixo da meta. Prepare nova avaliação antes de retomar.",
                        "lease_id": None, "lease_until": None})
                return
            cycle += 1
            old.update(similarity=score, metric="geometry-mean-f-score", evaluationSamples=count,
                       nativeCycleOffset=0, nativeEvalOffset=0, nativeEvalSum=0, nativeEvalCount=0)
            if score >= cfg["target"]:
                old.update(nativeEvalPhase="test", finalCandidate=old["checkpoint"])
            else:
                high = old.get("bestValidationScore")
                if high is None or score >= high + .5:
                    old.update(bestValidationScore=score, stagnantValidationCycles=0)
                else:
                    old["stagnantValidationCycles"] = int(old.get("stagnantValidationCycles", 0)) + 1
            if not persist():
                return
            if split == "validation" and score < cfg["target"] and old.get("stagnantValidationCycles", 0) >= 5:
                update({"status": "failed", "error": "Validação sem avanço em cinco ciclos. Revise a execução antes de continuar.",
                        "lease_id": None, "lease_until": None})
                return
