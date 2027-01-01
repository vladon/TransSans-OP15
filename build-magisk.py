"""Create a local, reproducible Magisk ZIP with a verified font."""
import argparse
import html
import json
import re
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
files["LICENSE"] = (root / "LICENSE").read_bytes()
# Generate both consumers from the same pinned list. No URLs from WebUI.
catalog = json.loads((module / "catalog.json").read_text())
golos = root / "fonts/golos-ui"
license_text = (golos / "OFL.txt").read_text(encoding="utf-8")
files["webroot/index.html"] = files["webroot/index.html"].replace(
    b"<!-- GOLOS_OFL -->", html.escape(license_text).encode()
)
rows = []
for key, item in catalog.items():
    extra = ""
    if key == "misans":
        if not (item["url"] == "https://hyperos.mi.com/font-download/MiSans_Latin.zip"
                and 256 <= item["archiveSize"] <= 16777216
                and re.fullmatch(r"[0-9a-f]{64}", item["archiveSha256"])):
            raise SystemExit("Invalid Xiaomi archive")
        extra = f' {item["archiveSize"]} {item["archiveSha256"]}'
    elif key == "golosui":
        font = (golos / "golos-ui_vf.ttf").read_bytes()
        if not (re.fullmatch(r"https://raw[.]githubusercontent[.]com/vladon/TransSans-OP15/[a-f0-9]{40}/fonts/golos-ui/golos-ui_vf[.]ttf", item["url"])
                and len(font) == item["size"] and sha256(font).hexdigest() == item["sha256"]):
            raise SystemExit("Invalid Golos UI VF source or digest")
    if not (re.fullmatch(r"[a-z][a-z0-9]{0,23}", key)
            and re.fullmatch(r"[0-9a-f]{64}", item["sha256"])
            and (key in ("misans", "golosui") or re.fullmatch(r"https://raw[.]githubusercontent[.]com/(google/fonts|DNFDEVS/medeo-font)/[a-zA-Z0-9%._/-]+[.]ttf", item["url"]))
            and 256 <= item["size"] <= 16777216
            and 1 <= item["min"] <= item["max"] <= 1000):
        raise SystemExit(f"Invalid catalog entry: {key}")
    rows.append(f'{key} {item["size"]} {item["sha256"]} {item["url"]}{extra}\n')
files["catalog.txt"] = "".join(rows).encode()
files["webroot/catalog.js"] = ("const catalog = " + json.dumps(catalog) + ";\n").encode()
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
