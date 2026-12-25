"""Worker and admin read the same versioned source registry."""
import json
from pathlib import Path

CATALOG = json.loads((Path(__file__).resolve().parents[2] / "src/lib/training/sources.json").read_text())
