"""Verifica documentos do lote sem executar conteúdo do vault."""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "vaults/doom"
ledger = json.loads((ROOT / "ingest/guias-producao.json").read_text(encoding="utf-8"))
rows = json.loads((ROOT / "index.json").read_text(encoding="utf-8"))
index = {row["path"]: row for row in rows}
if len(index) != len(rows) or len(ledger["files"]) != ledger["fileCount"]:
    raise ValueError("Contagem ou índice inválido")
for entry in ledger["files"]:
    relative = Path(entry["path"])
    if relative.is_absolute() or ".." in relative.parts:
        raise ValueError(f"Caminho inválido: {relative}")
    data = (ROOT / "content" / relative).read_bytes()
    if len(data) != entry["size"] or index[entry["path"]]["size"] != len(data):
        raise ValueError(f"Tamanho inválido: {relative}")
    if hashlib.sha256(data).hexdigest() != entry["sha256"]:
        raise ValueError(f"Hash inválido: {relative}")
print(f"Guias verificados: {ledger['fileCount']}")
