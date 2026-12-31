#!/usr/bin/env python3
"""Fetch only the pinned TransSans VF extent of the TECNO LJ6-OP full OTA."""

import hashlib
import lzma
import subprocess
import sys
import tempfile
from pathlib import Path

# Google OTA for TECNO/LJ6-OP, build 301500017. See SOURCE.md.
URL = "https://android.googleapis.com/packages/ota-api/package/bf57d8ade1b39223e976ca9e627f816be458f2bf.zip"
START = 1188666692
SIZE = 1373592
OP_SHA = "83366948ca1eee4a32c759b2e585f70f784c6aa6159f0ae9fd846faf880ccd10"
FONT_SHA = "8022ad5aac9eed227b92ff8052ea90e351442f7348b505bc4f4312fb9ddde16c"
OUTPUT = Path(__file__).resolve().with_name("TransSans-VF.ttf")


def get_extent():
    # Ignore local curl configuration. Refuse HTTP, full responses and oversized data.
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "extent"
        status = subprocess.check_output(
            [
                "curl",
                "-q",
                "-fsSL",
                "--proto",
                "=https",
                "--proto-redir",
                "=https",
                "--max-redirs",
                "8",
                "--retry",
                "2",
                "--max-time",
                "90",
                "--max-filesize",
                str(SIZE),
                "--range",
                f"{START}-{START + SIZE - 1}",
                "--output",
                str(path),
                "--write-out",
                "%{http_code}",
                URL,
            ]
        )
        if status != b"206" or path.stat().st_size != SIZE:
            raise ValueError("Server did not return the requested range")
        return path.read_bytes()


def unpack_cluster(block):
    """Decode one zero-padded raw LZ4 block of this particular EROFS image."""
    src = iter(block.lstrip(b"\0"))
    out = bytearray()

    def length(n):
        if n == 15:
            while True:
                extra = next(src)
                n += extra
                if extra != 255:
                    break
        return n

    for token in src:
        for _ in range(length(token >> 4)):
            out.append(next(src))
        low = next(src, None)
        if low is None:
            break
        distance = low + 256 * next(src)
        count = 4 + length(token & 15)
        if not 0 < distance <= len(out) or len(out) + count > 65536:
            raise ValueError("Invalid LZ4 match")
        for _ in range(count):
            out.append(out[-distance])
    return out


def extract(data):
    if len(data) != SIZE or hashlib.sha256(data).hexdigest() != OP_SHA:
        raise ValueError("OTA extent failed SHA-256 verification")
    image = lzma.decompress(data)
    if len(image) != 2**21:
        raise ValueError("Unexpected product extent size")
    font = b"".join(
        unpack_cluster(image[i * 4096 : (i + 1) * 4096]) for i in range(441, 493)
    )
    if len(font) != 327740 or hashlib.sha256(font).hexdigest() != FONT_SHA:
        raise ValueError("Font failed SHA-256 verification")
    return font


def main():
    if OUTPUT.exists():
        if hashlib.sha256(OUTPUT.read_bytes()).hexdigest() != FONT_SHA:
            raise ValueError("Existing TransSans-VF.ttf differs. Move it aside first.")
        print("Existing font verified:", FONT_SHA)
        return
    print("Downloading 1.37 MB from the Google OTA service...", flush=True)
    font = extract(get_extent())
    with OUTPUT.open("xb") as stream:
        stream.write(font)
    print("Verified TransSans-VF.ttf:", FONT_SHA)


if __name__ == "__main__":
    try:
        main()
    except (
        OSError,
        subprocess.CalledProcessError,
        ValueError,
        lzma.LZMAError,
    ) as error:
        sys.exit(f"Download failed: {error}")
