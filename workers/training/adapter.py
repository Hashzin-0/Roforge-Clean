"""Load a trained residual adapter for an engine using the same feature space."""
import torch
from huggingface_hub import hf_hub_download
from safetensors.torch import load_file


def load_adapter(repo, checkpoint, dimension, device="cpu", token=None):
    """Load a checkpoint produced by worker.py. The caller must match feature extraction."""
    if not 1 <= dimension <= 2048:
        raise ValueError("Dimensão inválida")
    path = hf_hub_download(repo, checkpoint, repo_type="model", token=token)
    model = torch.nn.Linear(dimension, dimension)
    model.load_state_dict(load_file(path, device="cpu"), strict=True)
    return model.to(device).eval()


@torch.no_grad()
def apply_adapter(features, model):
    """Apply the residual in the original feature space."""
    return features + model(features)
