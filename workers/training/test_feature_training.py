"""CPU tensor training and checkpoint/resume tests with local storage boundaries."""
import os
import shutil
import tempfile
import time
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

import torch
import feature_training


class Split:
    column_names = ["sample_id", "prediction", "reference"]

    def __init__(self, prefix, count):
        self.rows = [{"sample_id": f"{prefix}{i}", "prediction": [1., 2.], "reference": [1., 2.]}
                     for i in range(count)]

    def __len__(self):
        return len(self.rows)

    def __getitem__(self, key):
        if key == "sample_id":
            return [r[key] for r in self.rows]
        return self.rows[key]


class Storage:
    def __init__(self, root):
        self.root = Path(root)

    def dataset_info(self, _):
        return SimpleNamespace(sha="a" * 40)

    def upload_file(self, path_or_fileobj, path_in_repo, **_):
        dest = self.root / path_in_repo
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(path_or_fileobj, dest)


def tensors(rows, device):
    return tuple(torch.tensor([r[k] for r in rows], dtype=torch.float32, device=device)
                 for k in ("prediction", "reference"))


def similarity(error, ref):
    return 100 / (1 + (error / max(ref, 1e-12)) ** .5)


class ResumeTest(unittest.TestCase):
    def test_slice_and_resume_to_independent_test(self):
        data = {k: Split(k, n) for k, n in (("train", 2), ("validation", 1), ("test", 1))}
        job = {"id": "run", "lease_id": "lease1", "cycle": 0, "metrics": {},
               "config": {"dataset": "a/data", "output": "a/out", "samples": 2, "testSamples": 1,
                          "batch": 1, "learningRate": .01, "cycles": None, "target": 99.99}}
        job["config"]["target"] = 1
        data["train"].rows[0]["reference"] = [2., 4.]
        clock = SimpleNamespace(monotonic=time.monotonic, time=iter([0, 100]).__next__)
        with tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ, {
                "HF_TOKEN": "test", "TRAINING_DEADLINE_UNIX": "50", "TRAINING_SLICE_SECONDS": "0"}), \
             patch.object(feature_training, "load_dataset", return_value=data):
            updates = []
            def update(values):
                updates.append(values)
                return True
            with patch.object(feature_training, "time", clock):
                feature_training.train_features(job, Storage(tmp), torch.device("cpu"), update, lambda: False,
                                                tensors, lambda n, *_: n, similarity)
            self.assertEqual(updates[-1]["status"], "queued")
            saved = updates[-2]
            self.assertEqual(saved["metrics"]["progress"]["offset"], 1)
            resumed = {**job, **saved, "lease_id": "lease2"}
            with patch.dict(os.environ, {"TRAINING_DEADLINE_UNIX": "0"}), \
                 patch.object(feature_training, "hf_hub_download", side_effect=lambda _, path, **kw: str(Path(tmp) / path)):
                feature_training.train_features(resumed, Storage(tmp), torch.device("cpu"), update, lambda: False,
                                                tensors, lambda n, *_: n, similarity)
            self.assertEqual(updates[-1]["status"], "completed")
    
    def test_complete_after_independent_test(self):
        data = {k: Split(k, n) for k, n in (("train", 2), ("validation", 1), ("test", 1))}
        job = {"id": "run", "lease_id": "lease", "cycle": 0, "metrics": {},
               "config": {"dataset": "a/data", "output": "a/out", "samples": 2, "testSamples": 1,
                          "batch": 1, "learningRate": .01, "cycles": None, "target": 99.99}}
        with tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ, {
                "HF_TOKEN": "test", "TRAINING_DEADLINE_UNIX": "0", "TRAINING_SLICE_SECONDS": "0"}), \
             patch.object(feature_training, "load_dataset", return_value=data):
            updates = []
            def update(values):
                updates.append(values)
                return True
            feature_training.train_features(job, Storage(tmp), torch.device("cpu"), update, lambda: False,
                                            tensors, lambda n, *_: n, similarity)
            self.assertEqual(updates[-1]["status"], "completed")
            self.assertEqual(updates[-1]["metrics"]["testSimilarity"], 100)
            self.assertTrue((Path(tmp) / updates[-1]["metrics"]["checkpoint"]).is_file())


if __name__ == "__main__":
    unittest.main()
