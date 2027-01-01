"""Run the device shell locally with temporary files and simulated Android commands."""

import base64
import hashlib
from itertools import product
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parent
font = b"synthetic test font"
script = (
    (root / "device.sh")
    .read_text()
    .replace(
        "8022ad5aac9eed227b92ff8052ea90e351442f7348b505bc4f4312fb9ddde16c",
        hashlib.sha256(font).hexdigest(),
    )
)
default = "com.monotype.android.font.system.default.font"
more = "local.transsans.vf"
mock = """
send_font(){ printf "synthetic test font"; }
id(){ echo 0; }
am(){ echo 0; }
getprop(){
 case "$1" in
 ro.product.model) echo CPH2747;;
 ro.product.device) echo OP611FL1;;
 ro.build.version.sdk) echo 37;;
 ro.build.version.release) echo 17;;
 ro.build.display.id) echo 'CPH2747_17.0.2.301(EX01)';;
 ro.build.version.ota) echo CPH2747_11.C.86;;
 sys.boot_completed) echo 1;;
 ro.crypto.type) echo file;;
 esac
}
settings(){
 [ "$1 $2 $4 $5" = "--user 0 system current_typeface" ] || exit 22
 case "$3" in
 get) cat face;;
 put) [ ! -f deny ] || return 1; echo "$6" >face;;
 delete) echo null >face;;
 esac
}
getenforce(){ echo Enforcing; }
ls(){ echo u:object_r:oem_font_data_file:s0; }
stat(){
 case "$2" in
 %s) wc -c < "$3" | tr -d " ";;
 '%u:%a') echo 0:600;;
 '%u:%g:%a') echo 1000:1000:644;;
 *) echo 1000:1000;;
 esac
}
sync(){ :; }
chown(){ :; }
restorecon(){ :; }
"""
cases = [default, "other.font", "null", "", "deny", "later", "legacy"]
cn = (mock.replace("CPH2747", "PLK110").replace("OP611FL1", "OP60FFL1")
      .replace("EX01", "CN01").replace("11.C.86", "11.C.86_1860_202611250553"))
for props, web, start in product((mock, cn), (False, True), cases):
    with TemporaryDirectory() as temp:
        t = Path(temp).resolve()
        d = t / "data/format_unclear/font"
        d.mkdir(parents=True)
        src = script.replace("/data/", str(t) + "/data/").replace(
            "/system/", str(t) + "/system/"
        )
        for name, sha in [
            (
                "fonts/Roboto-Regular.ttf",
                "d5633ff957d2ecb1ce7716e86e11057091c3526042efe16fe1f65dfc06a65551",
            ),
            (
                "etc/font_fallback.xml",
                "cf20495587a08ed16f35304a899df416d67b44c67adc163379e230f9e18fa293",
            ),
        ]:
            p = t / "system" / name
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(name)
            src = src.replace(sha, hashlib.sha256(p.read_bytes()).hexdigest())
        (t / "system/fonts/RobotoStatic-Regular.ttf").touch()
        f = d / "Customized-Regular.ttf"
        face = d / "face"
        initial = default if start == "legacy" else start
        face.write_text(initial + "\n")
        old = start == "other.font"
        if old:
            f.write_bytes(b"old")

        def links(active):
            for a, b in [("Regular", "Roboto"), ("Static-Regular", "RobotoStatic")]:
                l = d / ("OplusOSUI-" + a + ".ttf")
                l.unlink(missing_ok=True)
                l.symlink_to(f if active else t / "system/fonts" / (b + "-Regular.ttf"))

        if web:
            mod = t / "data/adb/modules/transsans_op15"
            (mod / "webroot").mkdir(parents=True)
            (mod / "device.sh").write_text(src)
            payload = mod / "webroot/TransSans-VF.ttf"
            payload.write_bytes(font)
            src = ((root / "magisk/control.sh").read_text()
                   .replace("export PATH=/system/bin:/system/xbin", ":")
                   .replace("/data/", str(t) + "/data/")
                   .replace("8022ad5aac9eed227b92ff8052ea90e351442f7348b505bc4f4312fb9ddde16c",
                            hashlib.sha256(font).hexdigest())
                   .replace("/dev/.transsans_op15.lock", str(t / "lock")))

        def execute(mode, ok=True, properties=props):
            if web and mode == "check":
                mode = "probe"
            r = run(
                ["bash", "-s", *mode.split()],
                input=properties + src,
                text=True,
                cwd=d,
                capture_output=True,
            )
            assert (r.returncode == 0) == ok, (mode, r.stdout, r.stderr)
            return r.stdout + r.stderr

        links(old)
        if props == cn and start == default:
            for bad in (cn.replace("OP60FFL1", "OP611FL1"),
                        cn.replace("CN01", "EX01"),
                        cn.replace("C.86", "C.87"),
                        cn.replace("echo 37", "echo 36")):
                execute("install", False, bad)
                assert not f.exists() and not list(d.glob(".transsans*"))
                assert face.read_text().strip() == default
        if web:
            assert "STATE=ready" in execute("probe")
            execute("repair", False)
            execute("unknown", False)
            (t / "lock").mkdir()
            execute("install", False)
            (t / "lock").rmdir()
            if start == default:
                # Catalog data goes to the preview only, never the active TTF.
                execute("site unknown", False)
                (mod / "catalog.txt").write_text("sans 425060 fake fake\ngooglesans 4974940 fake fake\n")
                (mod / ".catalog").write_bytes(bytes(4974940))
                execute("catalog googlesans 26", False)
                last = execute("catalog googlesans 25").split("\n", 1)[1]
                assert len(base64.b64decode(last)) == 4974940 - 25 * 196608
                staging = mod / ".catalog"
                (mod / "download.sh").write_text(
                    'dd if=/dev/zero of="${0%/*}/.catalog" bs=425060 count=1 2>/dev/null')
                for bad in ("catalog ../file 0", "catalog mono 0", "catalog serif 0", "catalog sans 3", "catalog sans 1"):
                    execute(bad, False)
                execute("catalog sans 0", False, props.replace("echo 37", "echo 36"))
                assert not staging.exists()
                for index, length in enumerate((196608, 196608, 31844)):
                    size, encoded = execute(f"catalog sans {index}").split("\n", 1)
                    assert int(size) == 425060 and base64.b64decode(encoded) == bytes(length)
                assert not staging.exists() and not f.exists() and payload.read_bytes() == font
                payload.unlink()
                assert "PAYLOAD=missing" in execute("probe")
                execute("install", False)
                (mod / "download.sh").write_text("printf 'synthetic test font' > " +
                                                '"${0%/*}/webroot/TransSans-VF.ttf"')
                execute("download", False, props.replace("echo 37", "echo 36"))
                assert not payload.exists()
                execute("download")
                assert payload.read_bytes() == font and not f.exists()
                assert "PAYLOAD=missing" not in execute("probe")
                (mod / "download.sh").write_text("exit 1")
                execute("download")
            payload.write_bytes(b"wrong")
            execute("install", False)
            assert not list(d.glob(".transsans*"))
            payload.write_bytes(font)
        execute("check")
        if start == "deny":
            (d / "deny").touch()
        execute("install", start != "deny")
        assert f.read_bytes() == font
        if start != "deny":
            links(True)
            if web:
                assert "STATE=active" in execute("probe")
                assert "BACKUP=available" in execute("probe")
            execute("check")
            inode = f.stat().st_ino
            face.write_text(default)
            if web:
                assert "STATE=repair" in execute("probe")
                execute("repair")
            else:
                assert "More" in execute("check", False) and face.read_text() == default
                execute("install")
            assert f.stat().st_ino == inode and face.read_text().strip() == more
            execute("check")
        if web and start in (default, "other.font"):
            custom = b"\0\1\0\0" + bytes(range(256)) * 2
            token = hashlib.sha256(custom).hexdigest()

            def upload():
                execute(f"begin {token}")
                execute(f"chunk {token} 1 YWJj", False)
                for offset in (0, 300):
                    chunk = base64.b64encode(custom[offset:offset+300]).decode()
                    execute(f"chunk {token} {offset} {chunk}")

            if start == default:
                limit = 32 * 1024 * 1024
                execute(f"begin {token}")
                stage = mod / ".upload"
                with stage.open("wb") as out:
                    out.truncate(limit - 1)
                execute(f"chunk {token} {limit - 1} YWJj", False)
                assert stage.stat().st_size == limit - 1
                execute(f"chunk {token} {limit - 1} YQ==")
                assert stage.stat().st_size == limit
                execute(f"chunk {token} {limit} YQ==", False)
                execute(f"discard {token}")

            upload()
            (mod / ".upload").write_bytes(b"changed")
            execute(f"custom {token}", False)
            assert f.read_bytes() == font
            upload()
            execute(f"custom {token}")
            assert f.read_bytes() == custom and "FILE=custom" in execute("probe")
            size, encoded = execute(f"preview {token} 0").splitlines()
            assert int(size) == len(custom) and base64.b64decode(encoded) == custom
            execute(f"preview {token} 1", False)
            execute(f"preview {'0'*64} 0", False)
            if start == default:
                with f.open("ab") as out:
                    out.truncate(limit)
                size, encoded = execute(f"preview {token} 170").splitlines()
                assert int(size) == limit and len(base64.b64decode(encoded)) == limit - 170 * 196608
                execute(f"preview {token} 171", False)
                size, encoded = execute(f"preview {token} 10 large").splitlines()
                assert int(size) == limit and len(base64.b64decode(encoded)) == limit - 10 * 3145728
                execute(f"preview {token} 11 large", False)
                execute(f"preview {'0'*64} 0 large", False)
                with f.open("ab") as out:
                    out.truncate(limit + 1)
                execute(f"preview {token} 0", False)
                f.write_bytes(custom)
            f.write_bytes(b"outside change")
            execute("restore", False)
            f.write_bytes(custom)
            if start == default:
                execute("install")
                assert f.read_bytes() == font
            else:
                execute("restore")
                assert f.read_bytes() == b"old"
                upload()
                execute(f"custom {token}")
                assert f.read_bytes() == custom
        if web and start == default:
            saved = d / ".transsans-typeface"
            saved.write_bytes(b"")
            execute("restore", False)
            assert f.read_bytes() == font
            saved.write_text(default + "\n")
        if start == "legacy":
            (d / ".transsans-typeface").unlink()
        if start == "later":
            face.write_text("user.choice")
        if props == cn and start == default:
            updated = cn.replace("C.86", "C.87")
            result = execute("check", False, updated)
            assert not web or "BACKUP=available" in result
            execute("restore", properties=updated)
        else:
            execute("restore")
        assert face.read_text().strip() == (
            "user.choice" if start == "later" else initial
        )
        assert f.read_bytes() == b"old" if old else not f.exists()
        assert not list(d.glob(".transsans*"))
        print("PASS", "CN" if props == cn else "EX", "Magisk" if web else "ADB", repr(start))
