"""Read only the approved analytic fixture. Never let a dataset supply executable code."""
import hashlib
import json
import math
from pathlib import Path

from training_catalog import CATALOG

SMOKE = CATALOG["smoke"]


def bounded(path, maximum):
    with Path(path).open("rb") as stream:
        value = stream.read(maximum + 1)
    if len(value) > maximum:
        raise ValueError("O arquivo de fumaça excede o limite")
    return value


def checksum(value):
    return hashlib.sha256(value).hexdigest()


class SmokeData:
    def __init__(self, repo, revision, token, download):
        if repo != SMOKE["repo"] or revision != SMOKE["revision"]:
            raise ValueError("Revisão não autorizada do dataset de fumaça")
        self.files = {}
        self.repo, self.revision, self.token, self.download = repo, revision, token, download
        raw = self.fetch("roforge-training.json", 8192)
        if checksum(raw) != SMOKE["manifestSha256"]:
            raise ValueError("Manifesto de fumaça divergente")
        manifest = json.loads(raw)
        if (manifest["schema"] != "roforge-training-smoke-v1" or
                manifest["dimensions"] != SMOKE["dimensions"] or manifest["license"] != "cc0-1.0"):
            raise ValueError("Manifesto de fumaça incompatível")
        for split in ("train", "validation", "test"):
            entry = manifest["splits"][split]
            if (entry["path"] != f"data/{split}.jsonl" or entry["rows"] != SMOKE[split]
                    or type(entry["bytes"]) is not int or not 0 < entry["bytes"] <= 32768):
                raise ValueError("Partição de fumaça inválida")
            self.files[split] = entry
        self.seen = set()
        self.seen_vectors = set()
        self.loaded = {}

    def fetch(self, path, size):
        return bounded(self.download(self.repo, path, repo_type="dataset",
                                     revision=self.revision, token=self.token), size)

    def split(self, key):
        if key in self.loaded:
            return self.loaded[key]
        entry = self.files[key]
        raw = self.fetch(entry["path"], entry["bytes"])
        if len(raw) != entry["bytes"] or checksum(raw) != entry["sha256"]:
            raise ValueError("Conteúdo de fumaça não corresponde ao manifesto")
        rows = [json.loads(line) for line in raw.splitlines()]
        if len(rows) != entry["rows"]:
            raise ValueError("Número inesperado de amostras de fumaça")
        for i, row in enumerate(rows, start=1):
            if (row.get("sample_id") != f"roforge-smoke-v1-{key}-{i}" or row.get("family") != f"analytic-v1-{key}-{i}"
                    or row["family"] in self.seen):
                raise ValueError("Família ou ID inesperado no conjunto de fumaça")
            for field in ("prediction", "reference"):
                v = row.get(field)
                if (not isinstance(v, list) or len(v) != SMOKE["dimensions"]
                        or not all(type(n) in (int, float) and math.isfinite(n) for n in v)):
                    raise ValueError("Vetor inválido no conjunto de fumaça")
            fingerprint = tuple(row["prediction"])
            if fingerprint in self.seen_vectors:
                raise ValueError("Vetor de origem duplicado entre conjuntos")
            self.seen.add(row["family"])
            self.seen_vectors.add(fingerprint)
        self.loaded[key] = rows
        return rows
