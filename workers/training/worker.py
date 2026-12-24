"""Trusted worker for paired, same-space feature adapters. See docs/training.md."""
import os
import threading
import time
import logging
from datetime import datetime, timedelta, timezone

import torch
from datasets import load_dataset
from huggingface_hub import HfApi, hf_hub_download
from safetensors.torch import load_file, save_file
from supabase import create_client
import tempfile

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("training")


def deadline():
    return (datetime.now(timezone.utc) + timedelta(minutes=5)).isoformat()


def choose_device():
    if torch.cuda.is_available():
        props = torch.cuda.get_device_properties(0)
        return torch.device("cuda"), {"device": props.name, "memoryBytes": props.total_memory}
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return torch.device("mps"), {"device": "mps"}
    return torch.device("cpu"), {"device": "cpu"}


def batch_limit(requested, dim, device):
    # Conservative cap, including activations and the dense adapter.
    budget = 256 * 1024**2
    # Respect container memory limits when the host reports more RAM.
    try:
        available = os.sysconf("SC_AVPHYS_PAGES") * os.sysconf("SC_PAGE_SIZE")
        with open("/sys/fs/cgroup/memory.max", encoding="ascii") as f:
            limit = f.read().strip()
        if limit != "max":
            with open("/sys/fs/cgroup/memory.current", encoding="ascii") as f:
                available = min(available, max(0, int(limit) - int(f.read())))
        budget = min(budget, available // 4)
    except (OSError, ValueError, AttributeError):
        pass
    if device.type == "cuda":
        free, _ = torch.cuda.mem_get_info()
        budget = min(free // 4, 2 * 1024**3)
    capacity = max(1, (budget - dim * dim * 16) // max(1, dim * 32))
    return min(requested, capacity, 8192)


def tensors(rows, device):
    x = torch.tensor([r["prediction"] for r in rows], dtype=torch.float32, device=device)
    y = torch.tensor([r["reference"] for r in rows], dtype=torch.float32, device=device)
    if x.ndim != 2 or x.shape != y.shape or not 1 <= x.shape[1] <= 2048:
        raise ValueError("Vetores incompatíveis ou dimensão acima de 2048")
    if not torch.isfinite(x).all() or not torch.isfinite(y).all():
        raise ValueError("Vetores devem ser finitos")
    return x, y


def similarity(error_sum, ref_sum):
    # Relative RMSE mapped to 0..100. This is a proxy, not accuracy.
    return 100.0 / (1.0 + (error_sum / max(ref_sum, 1e-12)) ** 0.5)


def execute(db, job):
    cfg = job["config"]
    ident, lease = job["id"], job["lease_id"]
    stop = threading.Event()
    finished = threading.Event()

    def update(values):
        result = db.table("training_runs").update(values).eq("id", ident).eq("lease_id", lease).eq("status", "running").execute()
        return bool(result.data)

    def heartbeat():
        while not finished.wait(30):
            try:
                result = db.table("training_runs").update(
                    {"lease_until": deadline(), "updated_at": datetime.now(timezone.utc).isoformat()}
                ).eq("id", ident).eq("lease_id", lease).eq("status", "running").execute()
                if not result.data:
                    stop.set()
                    return
            except Exception:
                log.exception("Heartbeat falhou")
                stop.set()
                return

    thread = threading.Thread(target=heartbeat, daemon=True)
    thread.start()
    try:
        device, hardware = choose_device()
        if not update({"hardware": hardware}):
            return
        token = os.environ.get("HF_TOKEN")
        if not token:
            raise ValueError("HF_TOKEN de escrita é necessário")
        allowed = {r.strip() for r in os.environ.get("HF_ALLOWED_OUTPUT_REPOS", "").split(",") if r.strip()}
        if cfg["output"] not in allowed:
            raise ValueError("Repositório de saída não autorizado neste worker")
        api = HfApi(token=token)
        if os.environ.get("TRAINING_EXECUTOR", "local") == "actions" and cfg.get("mode", "features") != "features":
            raise ValueError("Actions aceita apenas adaptador vetorial")
        if cfg.get("mode", "features") == "native":
            from native_bridge import execute_native

            def native_stop():
                row = db.table("training_runs").select("status,lease_id").eq("id", ident).single().execute().data
                return stop.is_set() or row["status"] != "running" or row["lease_id"] != lease

            execute_native(job, api, device, update, native_stop)
            return
        previous_metrics = job.get("metrics") or {}
        revision = previous_metrics.get("datasetRevision") or api.dataset_info(cfg["dataset"]).sha
        if not revision:
            raise ValueError("Não foi possível fixar a revisão do dataset")
        if not update({"metrics": {**previous_metrics, "datasetRevision": revision}}):
            return
        dataset = load_dataset(cfg["dataset"], revision=revision, token=token, trust_remote_code=False)
        if not {"train", "validation", "test"}.issubset(dataset):
            raise ValueError("Dataset precisa dos splits train, validation e test")
        train, valid, test = dataset["train"], dataset["validation"], dataset["test"]
        if not all(len(split) for split in (train, valid, test)):
            raise ValueError("Splits vazios")
        if cfg["samples"] > len(train):
            raise ValueError("Dataset tem menos exemplos de treino que o total solicitado")
        for split in (train, valid, test):
            if not {"sample_id", "prediction", "reference"}.issubset(split.column_names):
                raise ValueError("Colunas necessárias ausentes")
        seen_ids = set()
        for split in (train, valid, test):
            ids = list(map(str, split["sample_id"]))
            if len(set(ids)) != len(ids) or seen_ids.intersection(ids):
                raise ValueError("Há IDs duplicados ou compartilhados entre splits")
            seen_ids.update(ids)
        x0, _ = tensors([train[0]], device)
        dim = x0.shape[1]
        # Residual linear adapter, initialized to the identity mapping.
        model = torch.nn.Linear(dim, dim, bias=True).to(device)
        torch.nn.init.zeros_(model.weight)
        torch.nn.init.zeros_(model.bias)
        cycle = job["cycle"]
        checkpoint = job.get("metrics", {}).get("checkpoint")
        if checkpoint:
            path = hf_hub_download(cfg["output"], checkpoint, token=token)
            model.load_state_dict(load_file(path, device="cpu"))
        optimizer = torch.optim.SGD(model.parameters(), lr=cfg["learningRate"])
        batch = batch_limit(cfg["batch"], dim, device)

        def check_stop():
            if stop.is_set():
                return True
            row = db.table("training_runs").select("status,lease_id").eq("id", ident).single().execute().data
            return row["status"] != "running" or row["lease_id"] != lease

        def measure(split):
            error_sum = ref_sum = 0.0
            with torch.no_grad():
                for start in range(0, len(split), batch):
                    if check_stop():
                        raise InterruptedError("Execução interrompida")
                    rows = [split[i] for i in range(start, min(start + batch, len(split)))]
                    x, y = tensors(rows, device)
                    error_sum += ((x + model(x) - y)**2).sum().item()
                    ref_sum += (y**2).sum().item()
            return error_sum, ref_sum

        start_cycle = cycle
        slice_cycles = int(os.environ.get("TRAINING_SLICE_CYCLES", "0"))
        if slice_cycles < 0:
            raise ValueError("Limite de ciclos inválido")
        while cfg["cycles"] is None or cycle < cfg["cycles"]:
            # Rotate through the available training samples deterministically.
            count = min(cfg["samples"], len(train))
            offset = (cycle * count) % len(train)
            for start in range(0, count, batch):
                if check_stop():
                    return
                indices = [(offset + i) % len(train) for i in range(start, min(start + batch, count))]
                rows = [train[int(i)] for i in indices]
                x, y = tensors(rows, device)
                optimizer.zero_grad()
                loss = torch.nn.functional.mse_loss(x + model(x), y)
                if not torch.isfinite(loss):
                    raise ValueError("Loss não finita")
                loss.backward()
                torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
                optimizer.step()
            error_sum, ref_sum = measure(valid)
            score = similarity(error_sum, ref_sum)
            cycle += 1
            # Unique lease path prevents an expired worker overwriting another worker.
            path = f"runs/{ident}/{lease}/cycle-{cycle}.safetensors"
            with tempfile.TemporaryDirectory() as tmp:
                local = os.path.join(tmp, "adapter.safetensors")
                save_file({k: v.detach().cpu().contiguous() for k, v in model.state_dict().items()}, local)
                api.upload_file(path_or_fileobj=local, path_in_repo=path, repo_id=cfg["output"], repo_type="model")
            metrics = {"similarity": score, "relativeRmse": (error_sum / max(ref_sum, 1e-12))**0.5,
                       "checkpoint": path, "datasetRevision": revision, "batch": batch, "trainSamples": count, "validationSamples": len(valid)}
            result = db.table("training_runs").update({"cycle": cycle, "metrics": metrics,
                "lease_until": deadline(), "updated_at": datetime.now(timezone.utc).isoformat()
            }).eq("id", ident).eq("lease_id", lease).eq("status", "running").execute()
            if not result.data:
                return
            if cfg["cycles"] is not None and score >= cfg["target"]:
                test_error, test_ref = measure(test)
                test_score = similarity(test_error, test_ref)
                metrics["testSimilarity"] = test_score
                metrics["testSamples"] = len(test)
                if test_score < cfg["target"]:
                    update({"status": "failed", "metrics": metrics,
                            "error": "Teste independente abaixo da meta. Prepare nova avaliação antes de retomar.",
                            "lease_id": None, "lease_until": None})
                else:
                    update({"status": "completed", "metrics": metrics, "lease_id": None, "lease_until": None})
                return
            if slice_cycles and cycle - start_cycle >= slice_cycles and (cfg["cycles"] is None or cycle < cfg["cycles"]):
                update({"status": "queued", "lease_id": None, "lease_until": None})
                return
        update({"status": "failed", "error": "Limite de ciclos atingido antes da meta",
                "lease_id": None, "lease_until": None})
    except InterruptedError:
        return
    except Exception as exc:
        log.exception("Falha na execução %s", ident)
        update({"status": "failed", "error": str(exc)[:500], "lease_id": None, "lease_until": None})
    finally:
        finished.set()
        thread.join(timeout=2)
        # A stop request is acknowledged only by the holder of this lease.
        db.table("training_runs").update({"status": "stopped", "lease_id": None, "lease_until": None}
        ).eq("id", ident).eq("lease_id", lease).eq("status", "stopping").execute()


def main():
    db = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_ROLE_KEY"])
    executor = os.environ.get("TRAINING_EXECUTOR", "local")
    if executor not in ("local", "actions"):
        raise ValueError("Executor inválido")
    once = "--once" in __import__("sys").argv
    while True:
        try:
            jobs = db.rpc("claim_training_run_for_executor", {"p_executor": executor}).execute().data
            if jobs:
                execute(db, jobs[0])
            else:
                if not once:
                    time.sleep(5)
            if once:
                return
        except Exception:
            log.exception("Falha no worker")
            if once:
                raise
            time.sleep(15)


if __name__ == "__main__":
    main()
