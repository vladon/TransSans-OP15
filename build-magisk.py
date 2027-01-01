"""Create a local, reproducible Magisk ZIP with a verified font."""
import argparse
from hashlib import sha256
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

parser = argparse.ArgumentParser()
parser.add_argument("--with-font", action="store_true", help="Private ZIP for local use only")
args = parser.parse_args()
root = Path(__file__).resolve().parent
module = root / "magisk"
files = {name: (module / name).read_bytes() for name in (
    "module.prop", "action.sh", "control.sh", "customize.sh", "download.sh", "cluster.awk",
    "webroot/index.html", "webroot/style.css", "webroot/app.js",
)}
files["device.sh"] = (root / "device.sh").read_bytes()
digest = next(line[5:] for line in files["device.sh"].decode().splitlines()
              if line.startswith("hash="))
if f"font_hash={digest}\n".encode() not in files["customize.sh"]:
    raise SystemExit("Inconsistent font checksums")
for name in ("control.sh", "download.sh"):
    if digest.encode() not in files[name]:
        raise SystemExit(f"Inconsistent font checksum in {name}")
if args.with_font:
    data = (root / "TransSans-VF.ttf").read_bytes()
    if sha256(data).hexdigest() != digest:
        raise SystemExit("Unexpected font SHA-256")
    files["webroot/TransSans-VF.ttf"] = data
files["skip_mount"] = b""
# Magisk sources customize.sh during installation. Only check runtime files.
files["SHA256SUMS"] = "".join(
    f"{sha256(data).hexdigest()}  {name}\n" for name, data in files.items()
    if name != "customize.sh"
).encode()
version = next(line.split("=")[1] for line in files["module.prop"].decode().splitlines()
               if line.startswith("version="))
suffix = "-private" if args.with_font else ""
out = root / f"TransSans-OP15-Magisk-{version}{suffix}.zip"
with ZipFile(out, "w") as archive:
    for name, data in files.items():
        info = ZipInfo(name)
        info.create_system = 3
        info.external_attr = (0o100755 if name.endswith(".sh") else 0o100644) << 16
        archive.writestr(info, data, compress_type=ZIP_DEFLATED)
print(sha256(out.read_bytes()).hexdigest(), out)
