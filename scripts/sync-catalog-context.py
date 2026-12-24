"""Refresh the Doom reference note from catalog metadata after verified imports."""
import base64
from collections import Counter
import gzip
import hashlib
import json
from pathlib import Path
import re

catalog = Path("assets/individual")
vault = Path("vaults/doom")
note = vault / "content/24 Catalogo/Assets individuais.md"
index = vault / "index.json"
counts = Counter()
samples = {}
hashes = set()

for filename, expected, digest in json.loads((catalog / "index.json").read_text()):
    data = (catalog / filename).read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(filename)
    rows = json.loads(gzip.decompress(data))
    if len(rows) != expected:
        raise ValueError(filename)
    for encoded, title, category, extension, *_ in rows:
        sha = base64.b64decode(encoded, validate=True).hex()
        if sha in hashes or len(sha) != 64:
            raise ValueError(sha)
        hashes.add(sha)
        counts[category] += 1
        samples.setdefault(category, (title, extension + "-" + sha[:24]))

header = note.read_text().split("## Categorias principais")[0]
lines = [header + "## Categorias principais", ""]
for category, count in sorted(counts.items()):
    title, slug = samples[category]
    lines.append(f"- **{category}** · {count} · {title} · `/api/v3.5/assets/{slug}/download`")

skills = json.loads(Path("skills/external/ash.json").read_text())
lines += ["", "## Skills de Roblox de AshExplained", "",
          "Consulte a Skill no catálogo antes de escolher uma ferramenta. Os pacotes incluem a licença MIT e os materiais de apoio disponíveis.", ""]
for skill in skills:
    slug = skill["slug"]
    if not re.fullmatch(r"ash-[a-z0-9-]+", slug):
        raise ValueError(slug)
    lines.append(f"- {skill['title']} · `/api/v3/catalog/skill/{slug}/archive`")

content = "\n".join(lines) + "\n"
raw = index.read_text()
pattern = r'("path":"24 Catalogo/Assets individuais\.md","size":)\d+'
updated, n = re.subn(pattern, lambda m: m[1] + str(len(content.encode())), raw)
if n != 1:
    raise ValueError("Expected one catalog note in Doom")
note.write_text(content)
index.write_text(updated)
print(len(hashes), counts)
