"""Verifica o lote Magnus sem executar os arquivos do parceiro."""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "vaults/doom"
ledger = json.loads((ROOT / "ingest/magnus-parceria.json").read_text(encoding="utf-8"))
rows = json.loads((ROOT / "index.json").read_text(encoding="utf-8"))
index = {row["path"]: row for row in rows}
if len(index) != len(rows) or len(ledger["files"]) != ledger["fileCount"]:
    raise ValueError("Contagem inválida")
for entry in ledger["files"]:
    path = Path(entry["path"])
    if path.is_absolute() or ".." in path.parts:
        raise ValueError(f"Caminho inválido: {path}")
    data = (ROOT / "content" / path).read_bytes()
    if len(data) != entry["size"] or index[entry["path"]]["size"] != len(data):
        raise ValueError(f"Tamanho inválido: {path}")
    if hashlib.sha256(data).hexdigest() != entry["sha256"]:
        raise ValueError(f"Hash inválido: {path}")
references = ROOT / "content/17 Bibliotecas Locais/Magnus/referencias.json"
if len(json.loads(references.read_text(encoding="utf-8"))) != ledger["referenceCount"]:
    raise ValueError("Contagem de referências inválida")
print(f"Magnus verificado: {ledger['fileCount']} arquivos e {ledger['referenceCount']} referências.")
