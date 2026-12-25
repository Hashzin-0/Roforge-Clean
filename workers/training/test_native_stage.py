import io
import json
from pathlib import Path
import tarfile
import tempfile
import unittest

from native_stage import check_test_partition, extract_data, safe_name, sha256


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


    def test_test_partition_checks_source_families_hashes_and_split(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            dev, final = root / "dev.jsonl", root / "test.jsonl"
            def write(path, records):
                path.write_text("".join(json.dumps({"split": split, "source_group": family, "sha256": digest * 64}) + "\n"
                                        for split, family, digest in records))
            write(dev, [("train", "Family A", "a"), ("validation", "Family B", "b")])
            write(final, [("test", "Family C", "c")])
            self.assertEqual(check_test_partition(dev, final), 1)
            for invalid in [("test", "family a", "c"), ("test", "Family C", "a"), ("train", "Family C", "c")]:
                write(final, [invalid])
                with self.assertRaises(ValueError):
                    check_test_partition(dev, final)


if __name__ == "__main__":
    unittest.main()
