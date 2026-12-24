import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from native_bridge import geometry_score, registry_entry


class NativeBridgeTests(unittest.TestCase):
    def test_geometry_score_rejects_failed_samples(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "results.jsonl"
            path.write_text(json.dumps({"status": "ok", "f_score": 0.8}) + "\n")
            self.assertEqual(geometry_score(path), (80.0, 1))
            path.write_text('{"status":"error"}\n')
            with self.assertRaises(ValueError):
                geometry_score(path)

    def test_registry_checks_engine_and_revision(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "registry.json"
            path.write_text(json.dumps({"owner/data": {"engine": "3d", "revision": "a" * 40}}))
            with patch.dict(os.environ, {"ROFORGE_NATIVE_REGISTRY": str(path)}):
                self.assertEqual(registry_entry({"dataset": "owner/data", "engine": "3d"})["engine"], "3d")
                with self.assertRaises(ValueError):
                    registry_entry({"dataset": "owner/data", "engine": "audio"})


if __name__ == "__main__":
    unittest.main()
