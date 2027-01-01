"""Build a public ZIP in a clean tree and exercise its installer offline."""
from hashlib import sha256
import json
from pathlib import Path
from shutil import copy2, copytree
from subprocess import run
from sys import executable
from tempfile import TemporaryDirectory
from zipfile import ZipFile

root = Path(__file__).resolve().parent
font = b"T" * 327740
mock = """
BOOTMODE=true
MODPATH=$PWD
abort() { echo "$*"; exit 1; }
ui_print() { echo "$*"; }
getprop() {
  case "$1" in
    ro.product.model) echo CPH2747 ;;
    ro.product.device) echo OP611FL1 ;;
    ro.build.display.id) echo 'PLK110_17.0.2.301(CN01)' ;;
    ro.build.version.ota) echo PLK110_11.C.86_1860_202611250553 ;;
  esac
}
stat() { wc -c < "$3" | tr -d ' '; }
set_perm_recursive() { :; }
set_perm() { :; }
"""
with TemporaryDirectory() as tmp:
    work = Path(tmp)
    copytree(root / "magisk", work / "magisk")
    copytree(root / "fonts/golos-ui", work / "fonts/golos-ui")
    for name in ("build-magisk.py", "device.sh", "LICENSE"):
        copy2(root / name, work)
    for file in (work / "device.sh", work / "magisk/customize.sh",
                 work / "magisk/control.sh", work / "magisk/download.sh"):
        file.write_text(file.read_text().replace(
            "8022ad5aac9eed227b92ff8052ea90e351442f7348b505bc4f4312fb9ddde16c",
            sha256(font).hexdigest(),
        ))
    (work / "TransSans-VF.ttf").write_bytes(font)
    run([executable, "build-magisk.py"], cwd=work, check=True)
    with ZipFile(next(work.glob("*.zip"))) as archive:
        props = dict(row.split("=", 1) for row in archive.read("module.prop").decode().splitlines())
        repo = "https://github.com/vladon/TransSans-OP15"
        assert props["updateJson"] == repo + "/releases/latest/download/update.json"
        version = props["version"]
        manifest = json.loads((root / "update.json").read_text())
        assert type(manifest["versionCode"]) is int
        assert manifest == {
            "version": version,
            "versionCode": int(props["versionCode"]),
            "zipUrl": f"{repo}/releases/download/{version}/{Path(archive.filename).name}",
            "changelog": f"https://raw.githubusercontent.com/vladon/TransSans-OP15/{version}/CHANGELOG.md",
        }
        assert version in (root / "CHANGELOG.md").read_text().splitlines()[0]
        assert archive.read("LICENSE") == (root / "LICENSE").read_bytes()
        assert b"Copyright (c) 2018, Paratype Inc" in archive.read("webroot/index.html")
        assert not any(p.lower().endswith((".ttf", ".otf")) for p in archive.namelist())
        for case in ("missing", "invalid", "download", "upgrade", "active", "fallback"):
            target = work / case
            archive.extractall(target)
            script = (target / "customize.sh").read_text()
            for prefix in ("/data/", "/sdcard/"):
                script = script.replace(prefix, str(target) + prefix)
            sources = {
                "active": "data/format_unclear/font/Customized-Regular.ttf",
                "upgrade": "data/adb/modules/transsans_op15/webroot/TransSans-VF.ttf",
                "download": "sdcard/Download/TransSans-VF.ttf",
            }
            for key, name in sources.items():
                path = target / name
                path.parent.mkdir(parents=True, exist_ok=True)
                if case == key or (case == "fallback" and key == "download"):
                    path.write_bytes(font)
                elif case in ("invalid", "fallback"):
                    path.write_bytes(b"!" * len(font))
            props = mock
            if case == "download":
                props = mock.replace("echo CPH2747", "echo PLK110").replace("OP611FL1", "OP60FFL1")
                for bad in (props.replace("OP60FFL1", "OP611FL1"),
                            props.replace("echo PLK110", "echo CPH2747"),
                            props.replace("CN01", "EX01"),
                            props.replace("C.86", "C.87")):
                    rejected = run(["sh"], input=bad + script, cwd=target, text=True, capture_output=True)
                    assert rejected.returncode != 0 and "PLK110" in rejected.stdout
                    assert not (target / "webroot/TransSans-VF.ttf").exists()
            result = run(["sh"], input=props + script, cwd=target, text=True, capture_output=True)
            ok = case not in ("missing", "invalid")
            assert result.returncode == 0, (case, result.stdout, result.stderr)
            if ok:
                assert (target / "webroot/TransSans-VF.ttf").read_bytes() == font
            else:
                assert "Download TransSans VF in WebUI" in result.stdout
                assert not (target / "webroot/TransSans-VF.ttf").exists()
            print("PASS", case)
