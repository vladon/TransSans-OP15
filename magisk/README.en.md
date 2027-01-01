# TransSans VF for Magisk · v0.1.2

[Installation and screenshots](../README.en.md#magisk-and-webui) · [Русский](README.md)

Both variants require root, Android 17 (API 37) and user 0.

**Experimental in v0.1.2 · ColorOS 17** — PLK110 / OP60FFL1 only, build `PLK110_17.0.2.301(CN01)`, OTA `PLK110_11.C.86_1860_202611250553`. We compared the CN01 OTA with EX01 and ran offline tests. Installation and rollback on a physical PLK110 remain unverified.

**OxygenOS 17 EX01** — CPH2747 / OP611FL1. We tested the local v0.1.0 build on CPH2747_17.0.2.301(EX01), Magisk Alpha 31100 and KsuWebUI 1.0 (48). The WebUI recognized the ADB installation, restored Roboto and applied TransSans again. After both reboots we checked the OPlus links and font setting. We also verified the More selection visually after reinstalling. The standalone More repair command has only been tested in simulation.

## Installation and recovery

The public v0.1.2 package imports a local TTF during installation. It checks the active OPlus font file, the previous module and `/sdcard/Download/TransSans-VF.ttf` in order. Only a file matching the expected size and SHA-256 is accepted.

**Verified v0.1.1 font import on a OnePlus 15** (CPH2747, OxygenOS 17.0.2.301 EX01). During an upgrade from v0.1.0 using the public GitHub ZIP, the installer copied the active font from `/data/format_unclear/font/Customized-Regular.ttf`. The copy matched the original TransSans VF byte for byte. After rebooting, we verified both OPlus links, the **More** selection and the WebUI preview at weights 400 and 700. The rollback data remained intact. We tested imports from the previous module and the Download folder only in offline tests.

**Verified upgrade from v0.1.1 to v0.1.2 on a OnePlus 15** (CPH2747, OxygenOS 17.0.2.301(EX01)). We installed the public Magisk ZIP from GitHub over v0.1.1. After rebooting, TransSans remained active, both OPlus links pointed to `Customized-Regular.ttf`, and **More** stayed selected. The WebUI preview worked at weights 400 and 700. SHA-256 checks confirmed that the font and rollback files were unchanged. We did not repeat the full rollback and reinstall cycle on v0.1.2.

If the WebUI keeps loading, check the KsuWebUI root grant in Magisk. After granting access, force-stop KsuWebUI and tap **Action** again. The slider changes the preview only.

The module shares `device.sh` and the rollback files with the ADB workflow. Both change `/data/format_unclear/font/Customized-Regular.ttf` and `System.current_typeface`. Disabling or removing the module leaves the font in place. To undo the change, restore in WebUI, reboot and check the result before removing the module.

If WebUI is unavailable, use `bash TransSans-ADB.sh status` and `bash TransSans-ADB.sh restore` from the project root. Inspect the output before rebooting. There is no automatic recovery. If Android fails to start, ADB, root or /data may be inaccessible. Check compatibility after every OTA. A replacement TTF blocks rollback to avoid overwriting a later choice.

## Build and test

Run `python3 build-magisk.py` for the public ZIP without the font. For a personal build, run `python3 download-font.py` and `python3 build-magisk.py --with-font`. Keep the `-private.zip` out of releases. See [font provenance](../SOURCE.md).

Run `python3 test-magisk.py` and `python3 test-transsans.py` for offline checks. To exercise the UI with a mock root bridge, extract the personal ZIP and run `node magisk/test-ui.cjs /path/to/extracted/module` with Playwright and Google Chrome available. The test writes preview.png in that directory.
