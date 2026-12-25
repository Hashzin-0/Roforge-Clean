"""Resumable, deterministic residual-vector training. Checkpoints are immutable."""
import os
import tempfile
import time
from uuid import uuid4

import torch
from datasets import load_dataset
from huggingface_hub import hf_hub_download
from safetensors.torch import load_file, save_file
from smoke_data import SMOKE, SmokeData


def train_features(job, api, device, update, stopped, tensors, batch_limit, similarity):
    cfg = job["config"]
    ident, lease = job["id"], job["lease_id"]
    metrics = dict(job.get("metrics") or {})
    token = os.environ["HF_TOKEN"]
    revision = metrics.get("datasetRevision") or api.dataset_info(cfg["dataset"]).sha
    if not revision:
        raise ValueError("Revisão do dataset indisponível")
    smoke = SmokeData(cfg["dataset"], revision, token, hf_hub_download) if cfg["dataset"] == SMOKE["repo"] else None
    test = None
    if smoke:
        train, valid = smoke.split("train"), smoke.split("validation")
        test_count = SMOKE["test"]
        metrics["datasetPurpose"] = "vector-infrastructure-smoke"
    else:
        dataset = load_dataset(cfg["dataset"], revision=revision, token=token, trust_remote_code=False)
        if not {"train", "validation", "test"}.issubset(dataset):
            raise ValueError("Dataset precisa dos splits train, validation e test")
        train, valid, test = (dataset[k] for k in ("train", "validation", "test"))
        test_count = len(test)
        seen = set()
        for split in (train, valid, test):
            if not {"sample_id", "prediction", "reference"}.issubset(split.column_names):
                raise ValueError("Colunas necessárias ausentes")
            ids = list(map(str, split["sample_id"]))
            if len(set(ids)) != len(ids) or seen.intersection(ids):
                raise ValueError("IDs duplicados ou compartilhados entre splits")
            seen.update(ids)
    if not all((len(train), len(valid), test_count)) or cfg["samples"] > len(train):
        raise ValueError("Splits vazios ou treino menor que o solicitado")
    if cfg["testSamples"] > test_count:
        raise ValueError("Dataset tem menos referências de teste que o solicitado")
    x0, _ = tensors([train[0]], device)
    dim = x0.shape[1]
    model = torch.nn.Linear(dim, dim, bias=True).to(device)
    torch.nn.init.zeros_(model.weight)
    torch.nn.init.zeros_(model.bias)
    if metrics.get("checkpoint"):
        model.load_state_dict(load_file(hf_hub_download(cfg["output"], metrics["checkpoint"], token=token), device="cpu"))
    # Plain SGD has no momentum or other optimizer state to restore.
    optimizer = torch.optim.SGD(model.parameters(), lr=cfg["learningRate"])
    batch = batch_limit(cfg["batch"], dim, device)
    cycle = job["cycle"]
    progress = dict(metrics.get("progress") or {"phase": "train", "offset": 0, "error": 0.0, "reference": 0.0})
    metrics.update(datasetRevision=revision, batch=batch, trainSamples=cfg["samples"], validationSamples=len(valid))
    seconds = int(os.environ.get("TRAINING_SLICE_SECONDS", "0"))
    if seconds < 0:
        raise ValueError("Duração do lote inválida")
    deadline = int(os.environ.get("TRAINING_DEADLINE_UNIX", "0"))
    started = time.monotonic()
    saved = checked = started

    def checkpoint():
        nonlocal saved
        # A unique path makes the database pointer and cursor consistent even on crashes.
        path = f"runs/{ident}/{lease}/{uuid4().hex}.safetensors"
        with tempfile.TemporaryDirectory() as tmp:
            local = os.path.join(tmp, "adapter.safetensors")
            save_file({k: v.detach().cpu().contiguous() for k, v in model.state_dict().items()}, local)
            api.upload_file(path_or_fileobj=local, path_in_repo=path, repo_id=cfg["output"], repo_type="model")
        metrics.pop("retryCount", None)
        metrics.update(checkpoint=path, progress=dict(progress))
        if not update({"cycle": cycle, "metrics": metrics, "error": None}):
            return False
        saved = time.monotonic()
        return True

    if cfg["cycles"] is not None and cycle >= cfg["cycles"] and progress["phase"] != "test":
        update({"status": "failed", "error": "Limite de ciclos atingido antes da meta",
                "lease_id": None, "lease_until": None})
        return
    while True:
        now = time.monotonic()
        if now - checked >= 10:
            if stopped():
                return
            checked = now
        if (seconds and now - started >= seconds) or (deadline and time.time() >= deadline):
            if checkpoint():
                update({"status": "queued", "lease_id": None, "lease_until": None})
            return
        phase = progress["phase"]
        offset = progress["offset"]
        size = {"train": cfg["samples"], "validation": len(valid), "test": cfg["testSamples"]}[phase]
        end = min(offset + batch, size)
        if offset < size:
            if phase == "train":
                base = (cycle * cfg["samples"]) % len(train)
                rows = [train[(base + i) % len(train)] for i in range(offset, end)]
                x, y = tensors(rows, device)
                optimizer.zero_grad()
                loss = torch.nn.functional.mse_loss(x + model(x), y)
                if not torch.isfinite(loss):
                    raise ValueError("Loss não finita")
                loss.backward()
                torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
                optimizer.step()
            else:
                if phase == "test" and test is None:
                    test = smoke.split("test")
                split = valid if phase == "validation" else test
                with torch.no_grad():
                    x, y = tensors([split[i] for i in range(offset, end)], device)
                    progress["error"] += ((x + model(x) - y)**2).sum().item()
                    progress["reference"] += (y**2).sum().item()
            progress["offset"] = end
        if progress["offset"] >= size:
            if phase == "train":
                progress = {"phase": "validation", "offset": 0, "error": 0.0, "reference": 0.0}
            elif phase == "validation":
                score = similarity(progress["error"], progress["reference"])
                metrics.update(similarity=score, relativeRmse=(progress["error"] / max(progress["reference"], 1e-12))**0.5)
                cycle += 1
                if score >= cfg["target"]:
                    progress = {"phase": "test", "offset": 0, "error": 0.0, "reference": 0.0}
                elif cfg["cycles"] is not None and cycle >= cfg["cycles"] and progress["phase"] != "test":
                    if checkpoint():
                        update({"status": "failed", "error": "Limite de ciclos atingido antes da meta",
                                "lease_id": None, "lease_until": None})
                    return
                else:
                    progress = {"phase": "train", "offset": 0, "error": 0.0, "reference": 0.0}
                if not checkpoint():
                    return
            else:
                score = similarity(progress["error"], progress["reference"])
                metrics.update(testSimilarity=score, testSamples=cfg["testSamples"])
                progress = {"phase": "test", "offset": size, "error": progress["error"], "reference": progress["reference"]}
                if checkpoint():
                    passed = score >= cfg["target"]
                    update({"status": "completed" if passed else "failed", "metrics": metrics,
                            "error": None if passed else "Teste independente abaixo da meta. Prepare nova avaliação antes de retomar.",
                            "lease_id": None, "lease_until": None})
                return
        if time.monotonic() - saved >= 300 and not checkpoint():
            return
