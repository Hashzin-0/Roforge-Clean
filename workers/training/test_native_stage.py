import io
from pathlib import Path
import tarfile
import tempfile
import unittest

from native_stage import extract_data, safe_name, sha256


class NativeStageTests(unittest.TestCase):
    def test_names(self):
        self.assertEqual(str(safe_name("prepared/a.json")), "prepared/a.json")
        for name in ("../a", "/a", "x/../a", "x\\a", ""):
            with self.assertRaises(ValueError):
                safe_name(name)

    def test_archive_only_data(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name, valid in (("features-0.npz", True), ("../escape.json", False), ("worker.py", False)):
                archive = root / "bundle.tar"
                with tarfile.open(archive, "w") as tar:
                    data = b"example"
                    member = tarfile.TarInfo(name)
                    member.size = len(data)
                    tar.addfile(member, io.BytesIO(data))
                dest = root / ("ok" if valid else "bad")
                if valid:
                    extract_data(archive, dest)
                    self.assertEqual((dest / name).read_bytes(), data)
                    self.assertEqual(len(sha256(dest / name)), 64)
                else:
                    with self.assertRaises(ValueError):
                        extract_data(archive, dest)

    def test_archive_rejects_links(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            with tarfile.open(root / "bundle.tar", "w") as tar:
                member = tarfile.TarInfo("link.json")
                member.type = tarfile.SYMTYPE
                member.linkname = "/etc/passwd"
                tar.addfile(member)
            with self.assertRaises(ValueError):
                extract_data(root / "bundle.tar", root / "data")


if __name__ == "__main__":
    unittest.main()
