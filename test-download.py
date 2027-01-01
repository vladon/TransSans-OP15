"""Offline tests. Use only synthetic data, even when a real TTF exists locally."""

import hashlib
import lzma
import zipfile
import runpy
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, main
from unittest.mock import patch

api = runpy.run_path(str(Path(__file__).with_name("download-font.py")))


class DownloadTests(TestCase):
    def test_lz4(self):
        self.assertEqual(
            api["unpack_cluster"](b"\0\x32abc\x03\x00\x50hello"), b"abcabcabchello"
        )
        with self.assertRaises(ValueError):
            api["unpack_cluster"](b"\x10x\0\0")

    def test_invalid_operation(self):
        for data in (b"", bytes(api["SIZE"])):
            with self.assertRaises(ValueError):
                api["extract"](data)

    def test_do_not_overwrite(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "font.ttf"
            path.write_bytes(b"existing")
            with patch.dict(api["main"].__globals__, OUTPUT=path):
                with self.assertRaises(ValueError):
                    api["main"]()
                self.assertEqual(path.read_bytes(), b"existing")

    def test_phone_download(self):
        # The real shell pipeline, with a synthetic XZ extent and no network.
        module = Path(__file__).resolve().parent / "magisk"
        script = (module / "download.sh").read_text()
        for value in (api["FONT_SHA"], api["OP_SHA"], api["URL"],
                      str(api["SIZE"]), f'{api["START"]}-{api["START"] + api["SIZE"] - 1}'):
            self.assertIn(value, script)
        block = b"\x32abc\x03\x00\x50hello".rjust(4096, b"\0")
        expected = b"abcabcabchello" * 52
        image = bytes(441 * 4096) + block * 52 + bytes(19 * 4096)
        part = lzma.compress(image)
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "webroot").mkdir()
            (root / "cluster.awk").write_bytes((module / "cluster.awk").read_bytes())
            (root / "part.xz").write_bytes(part)
            # Delegate the BusyBox applets to host tools.
            bb = root / "busybox"
            bb.write_text('#!/bin/sh\nexec "$@"\n')
            bb.chmod(0o700)
            script = (script.replace("/data/adb/magisk/busybox", '"$mod/busybox"')
                      .replace(str(api["SIZE"]), str(len(part)))
                      .replace("327740", str(len(expected)))
                      .replace(api["OP_SHA"], hashlib.sha256(part).hexdigest())
                      .replace(api["FONT_SHA"], hashlib.sha256(expected).hexdigest()))
            dest = root / "webroot/TransSans-VF.ttf"
            dest.write_bytes(b"keep")
            for mode in ("network", "timeout", "full", "short", "corrupt", "bad-font", "retry", "valid"):
                fake = {
                    "network": "return 1",
                    "timeout": "return 28",
                    "retry": 'if [ "$attempt" -lt 3 ]; then return 7; fi; cp "$mod/part.xz" part; echo 206',
                    "full": 'cp "$mod/part.xz" part; echo 200',
                    "short": "echo x > part; echo 206",
                    "corrupt": f"dd if=/dev/zero of=part bs={len(part)} count=1; echo 206",
                }.get(mode, 'cp "$mod/part.xz" part; echo 206')
                source = 'sleep() { :; }\ncurl() { echo "$attempt" >> "$mod/calls"; ' + fake + "; }\n" + script
                if mode == "bad-font":
                    source = source.replace(hashlib.sha256(expected).hexdigest(), "bad")
                path = root / "download.sh"
                path.write_text(source)
                result = subprocess.run(["sh", str(path)], capture_output=True)
                success = mode in ("valid", "retry")
                self.assertEqual(result.returncode == 0, success, result.stderr)
                self.assertEqual(dest.read_bytes(), expected if success else b"keep")
                self.assertEqual((root / "calls").read_text().splitlines(),
                                 ["1", "2", "3"] if mode in ("timeout", "retry") else ["1"])
                (root / "calls").unlink()
                self.assertFalse(list(root.glob(".ota.*")))

    def test_catalog_download(self):
        module = Path(__file__).resolve().parent / "magisk"
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            script = root / "download.sh"
            script.write_text("""
curl() {
    echo called >> "$mod/calls"
    cp "$mod/input" part
    echo 200
}
""" + (module / "download.sh").read_text())
            good = b"A" * 1024
            digest = hashlib.sha256(good).hexdigest()
            (root / "catalog.txt").write_text(f"inter 1024 {digest} https://example.org/font.ttf\n")
            dest = root / ".catalog"
            dest.write_bytes(b"previous")
            for key, data in [("unknown", good), ("inter", b"x"), ("inter", b"B" * 1024), ("inter", good)]:
                (root / "input").write_bytes(data)
                result = subprocess.run(["sh", str(script), key], capture_output=True)
                success = key == "inter" and data == good
                self.assertEqual(result.returncode == 0, success, result.stderr)
                self.assertEqual(dest.read_bytes(), good if success else b"previous")
                self.assertFalse(list(root.glob(".ota.*")))
            self.assertEqual((root / "calls").read_text().count("called"), 3)

            # A damaged ZIP or unexpected extracted font must leave staging intact.
            for case in ("bad_zip", "bad_font", "valid"):
                payload = b"B" * 1024
                with zipfile.ZipFile(root / "input", "w") as archive:
                    archive.writestr("MiSans Latin/可变字体/MiSansLatinVF.ttf", payload)
                    archive.writestr("other.ttf", good)
                data = (root / "input").read_bytes()
                if case == "bad_zip":
                    (root / "input").write_bytes(b"!" + data[1:])
                expected = good if case == "bad_font" else payload
                (root / "catalog.txt").write_text(
                    f"misans 1024 {hashlib.sha256(expected).hexdigest()} https://example.org/font.zip "
                    f"{len(data)} {hashlib.sha256(data).hexdigest()}\n"
                )
                result = subprocess.run(["sh", str(script), "misans"], capture_output=True)
                self.assertEqual(result.returncode == 0, case == "valid", result.stderr)
                self.assertEqual(dest.read_bytes(), payload if case == "valid" else good)
                self.assertFalse(list(root.glob(".ota.*")))

    def test_one_font_digest(self):
        for name in ("device.sh", "TransSans-ADB.sh"):
            self.assertIn(api["FONT_SHA"], Path(__file__).with_name(name).read_text())


if __name__ == "__main__":
    main()
