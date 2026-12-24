"""Verifica o lote Ropilot sem executar os arquivos importados."""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "vaults/doom/content"
ledger = json.loads((ROOT / "vaults/doom/ingest/ropilot-research.json").read_text(encoding="utf-8"))
index = {entry["path"]: entry for entry in json.loads(
    (ROOT / "vaults/doom/index.json").read_text(encoding="utf-8")
)}
for entry in ledger["files"]:
    relative = Path(entry["path"])
    if relative.is_absolute() or ".." in relative.parts:
        raise ValueError(f"Caminho inválido: {relative}")
    path = CONTENT / relative
    data = path.read_bytes()
    if len(data) != entry["size"] or hashlib.sha256(data).hexdigest() != entry["sha256"]:
        raise ValueError(f"Hash ou tamanho divergente: {relative}")
    if index.get(entry["path"], {}).get("size") != len(data):
        raise ValueError(f"Índice divergente: {relative}")
if len(ledger["files"]) != ledger["fileCount"]:
    raise ValueError("Contagem divergente")
print(f"Lote Ropilot verificado: {ledger['fileCount']} arquivos.")
