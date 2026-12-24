import unittest
import torch
from worker import similarity, batch_limit, tensors


class TrainingTests(unittest.TestCase):
    def test_similarity(self):
        self.assertEqual(similarity(0, 10), 100)
        self.assertLess(similarity(4, 10), similarity(1, 10))

    def test_batch(self):
        self.assertLessEqual(batch_limit(100, 32, torch.device("cpu")), 100)

    def test_shapes(self):
        x, y = tensors([{"prediction": [1, 2], "reference": [2, 3]}], torch.device("cpu"))
        self.assertEqual(x.shape, y.shape)
        with self.assertRaises(ValueError):
            tensors([{"prediction": [1], "reference": [1, 2]}], torch.device("cpu"))


if __name__ == "__main__":
    unittest.main()
