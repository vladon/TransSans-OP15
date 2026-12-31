"""Offline tests. Use only synthetic data, even when a real TTF exists locally."""

import runpy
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

    def test_one_font_digest(self):
        for name in ("device.sh", "TransSans-ADB.sh"):
            self.assertIn(api["FONT_SHA"], Path(__file__).with_name(name).read_text())


if __name__ == "__main__":
    main()
