"""Build the manually installed Obsidian plugin. This command does not install it."""
from pathlib import Path
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[2]
PLUGIN = "roforge-offline-sync"
SOURCE = ROOT / "plugins" / PLUGIN
PUBLIC = ROOT / "public" / "downloads" / "obsidian" / f"{PLUGIN}.zip"


def build():
    with tempfile.TemporaryDirectory(prefix="roforge-obsidian-") as tmp:
        bundle = Path(tmp) / "main.js"
        subprocess.run([
            "node", str(ROOT / "node_modules/esbuild/bin/esbuild"),
            str(SOURCE / "main-source.cjs"), "--bundle", "--platform=node",
            "--target=node18", "--charset=utf8", "--format=cjs", "--external:obsidian",
            f"--outfile={bundle}",
        ], cwd=ROOT, check=True)
        work = Path(tmp) / PUBLIC.name
        files = {
            "main.js": bundle,
            "manifest.json": SOURCE / "manifest.json",
            "LEIA-ME.md": SOURCE / "LEIA-ME.md",
            "LICENSE.txt": ROOT / "LICENSE",
        }
        with zipfile.ZipFile(work, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as out:
            for name in sorted(files):
                entry = zipfile.ZipInfo(f"{PLUGIN}/{name}", (2026, 12, 22, 0, 0, 0))
                entry.compress_type = zipfile.ZIP_DEFLATED
                entry.external_attr = 0o100644 << 16
                out.writestr(entry, files[name].read_bytes())
        PUBLIC.parent.mkdir(parents=True, exist_ok=True)
        PUBLIC.write_bytes(work.read_bytes())
        print(f"Plugin empacotado sem instalação: {PUBLIC.relative_to(ROOT)}")


if __name__ == "__main__":
    build()
