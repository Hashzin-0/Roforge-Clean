"""Evaluate a trusted native 3D checkpoint against paired reference meshes."""
import argparse
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import sys


def main():
    parser = argparse.ArgumentParser()
    for name in ("root", "manifest", "cache", "checkpoint", "output"):
        parser.add_argument("--" + name, required=True)
    parser.add_argument("--device", choices=["cpu", "cuda"], required=True)
    parser.add_argument("--condition", choices=["text", "image"], required=True)
    parser.add_argument("--limit", type=int, required=True)
    parser.add_argument("--split", choices=["validation","test"], required=True)
    parser.add_argument("--offset", type=int, default=0)
    args = parser.parse_args()
    if args.limit < 1 or args.offset < 0:
        raise ValueError("Limite inválido")
    # These modules come from the trusted, locally installed engine.
    shape = Path(args.root) / "workers" / "shape"
    sys.path.insert(0, str(shape))
    from dataset import read_manifest, prompts
    from benchmark import compare
    import numpy as np
    import torch
    import trimesh
    from PIL import Image
    from shap_e.models.configs import model_from_config
    from shap_e.models.download import load_config, load_model
    from shap_e.models.generation import pretrained_clip
    from shap_e.diffusion.gaussian_diffusion import diffusion_from_config
    from shap_e.diffusion.sample import sample_latents
    from shap_e.util.notebooks import decode_latent_mesh

    pretrained_clip.default_cache_dir = lambda: args.cache
    device = torch.device(args.device)
    saved = torch.load(args.checkpoint, map_location="cpu", weights_only=True)
    if saved["base"] != "shap-e-" + args.condition + "300M":
        raise ValueError("Checkpoint incompatível")
    model = model_from_config(load_config(args.condition + "300M", cache_dir=args.cache), device=device)
    model.load_state_dict(saved["state_dict"], strict=True)
    model.eval()
    del saved
    transmitter = load_model("transmitter", device, cache_dir=args.cache).eval()
    diffusion = diffusion_from_config(load_config("diffusion", cache_dir=args.cache))
    rows = [r for r in read_manifest(args.manifest) if r["split"] == args.split][args.offset:args.offset + args.limit]
    if not rows:
        raise ValueError("Split de avaliação vazio")
    with torch.no_grad(), open(args.output, "w", encoding="utf-8") as out:
        for row in rows:
            reference = trimesh.load_mesh(str(row["asset_path"]), process=False, skip_materials=True)
            vertices = np.asarray(reference.vertices)[:, [0, 2, 1]].copy()
            vertices[:, 2] *= -1
            variants = prompts(row) if args.condition == "text" else [None]
            for variant, prompt in enumerate(variants):
                seed = int.from_bytes(hashlib.sha256((row["sha256"] + ":" + str(variant)).encode()).digest()[:4], "big")
                torch.manual_seed(seed)
                if args.condition == "image":
                    if not row["image_path"]:
                        raise ValueError("Imagem de referência ausente")
                    with Image.open(row["image_path"]) as image:
                        kwargs = {"images": [image.convert("RGB")]}
                else:
                    kwargs = {"texts": [prompt[:1000]]}
                latent = sample_latents(batch_size=1, model=model, diffusion=diffusion,
                    guidance_scale=15.0, model_kwargs=kwargs, progress=False, clip_denoised=True,
                    use_fp16=device.type == "cuda", use_karras=True, karras_steps=64,
                    sigma_min=1e-3, sigma_max=160, s_churn=0)[0]
                mesh = decode_latent_mesh(transmitter, latent).tri_mesh()
                obj = io.StringIO()
                mesh.write_obj(obj)
                predicted = trimesh.load(io.StringIO(obj.getvalue()), file_type="obj", process=False)
                metrics = compare((predicted.vertices, predicted.faces), (vertices, reference.faces), seed)
                out.write(json.dumps({"status": "ok", "asset_sha256": row["sha256"],
                                      "variant": variant, "seed": seed, **metrics}) + "\n")
                out.flush()


if __name__ == "__main__":
    main()

