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
        if os.environ.get("TRAINING_EXECUTOR", "local") == "actions":
            torch.set_num_threads(2)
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
        from feature_training import train_features

        def stopped():
            if stop.is_set():
                return True
            row = db.table("training_runs").select("status,lease_id").eq("id", ident).single().execute().data
            return row["status"] != "running" or row["lease_id"] != lease

        train_features(job, api, device, update, stopped, tensors, batch_limit, similarity)
    except InterruptedError:
        return
    except Exception as exc:
        import httpx
        status = getattr(getattr(exc, "response", None), "status_code", None)
        transient = isinstance(exc, (httpx.TransportError, TimeoutError, ConnectionError)) or status in (429, 500, 502, 503, 504)
        if transient and os.environ.get("TRAINING_EXECUTOR") == "actions":
            row = db.table("training_runs").select("metrics").eq("id", ident).single().execute().data
            metrics = dict(row.get("metrics") or {})
            retries = int(metrics.get("retryCount", 0)) + 1
            metrics["retryCount"] = retries
            delay = min(3600, 60 * 2 ** min(retries - 1, 6))
            update({"status": "queued", "metrics": metrics, "error": "Falha temporária; nova tentativa agendada",
                    "retry_after": (datetime.now(timezone.utc) + timedelta(seconds=delay)).isoformat(),
                    "lease_id": None, "lease_until": None})
            return
        log.error("Falha na execução %s (%s)", ident, type(exc).__name__)
        update({"status": "failed", "error": "Falha no treinamento: " + type(exc).__name__,
                "lease_id": None, "lease_until": None})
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
            if executor == "actions":
                jobs = db.rpc("claim_training_actions_slice").execute().data
            else:
                jobs = db.rpc("claim_training_run_for_executor", {"p_executor": "local"}).execute().data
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
