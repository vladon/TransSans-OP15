# TransSans VF for OnePlus 15

[Русский](README.md) · [OxygenOS 17 research](RESEARCH.en.md) · [Font source and verification](SOURCE.md)

Install TransSans VF 1.04 with root using **Magisk WebUI** or **USB ADB**. Both methods use the OPlus custom font directory and leave the region and system partitions unchanged.

**Can I do this without root?** We found no supported way to install an arbitrary system-wide TTF on the tested build without root. The [research report](RESEARCH.en.md) explains how Theme Store applies HomeRun, why Settings can highlight Roboto, and what we learned about zFont, QR previews, Shizuku and overlays.

**Discussion** · [XDA Forums in English](https://xdaforums.com/t/root-transsans-vf-from-tecno-pova-7-for-oneplus-15-oxygenos-17.4816061/) · [4PDA in Russian](https://4pda.to/forum/index.php?showtopic=1115315&st=1840#entry146757164)

[Download Magisk ZIP v0.1.2](https://github.com/vladon/TransSans-OP15/releases/download/v0.1.2/TransSans-OP15-Magisk-v0.1.2.zip) · [Prepare the TTF and install](#magisk-and-webui) · [Install via ADB](#usb-adb)

## Screenshots

| Before · Roboto | After · TransSans VF | After reboot · More |
|:---:|:---:|:---:|
| ![Display settings with Roboto](screenshots/roboto.png) | ![Display settings with TransSans VF](screenshots/transsans.png) | ![More selected in the Font settings after reboot](screenshots/more.png) |

Compare the **Display & brightness** heading and the text under **Adaptive tone** on a OnePlus 15 running OxygenOS 17. Click an image to see it at full size.

## Compatibility

Both methods require root, Android 17 (API 37) and the primary user (0). No region change is required.

**OxygenOS 17** — CPH2747 / OP611FL1. We verified the v0.1.1 → v0.1.2 upgrade on a OnePlus 15 running 17.0.2.301(EX01). Other EX01 / 11.C builds must pass the same device, SELinux, Roboto and XML checks.

**Experimental in v0.1.2 · ColorOS 17** — PLK110 / OP60FFL1 only, build `PLK110_17.0.2.301(CN01)`, OTA `PLK110_11.C.86_1860_202611250553`. We compared the CN01 OTA with EX01 and ran offline tests. Installation and rollback on a physical PLK110 remain unverified.

Before applying the font, run **Проверить** in WebUI or `bash TransSans-ADB.sh check`. If the font links are unexpected, select Roboto in Settings if available and check again. Stop if the check fails. After an unsupported OTA, you can still restore an existing backup using the installed module or ADB.

**Back up first.** There is no boot-loop recovery mechanism. Rollback depends on working ADB, root and access to /data. Disabling Magisk modules does not revert the change.

## Magisk and WebUI

[Download module v0.1.2](https://github.com/vladon/TransSans-OP15/releases/download/v0.1.2/TransSans-OP15-Magisk-v0.1.2.zip) · [Release and SHA-256](https://github.com/vladon/TransSans-OP15/releases/tag/v0.1.2) · [Build and test guide](magisk/README.en.md)

**The ZIP excludes the font.** If you already installed TransSans VF using this project's ADB script or an earlier module, the installer can reuse the verified copy on your phone. For a fresh install, prepare the font on macOS or Linux with Python 3.9+, lzma and curl.

```bash
git clone https://github.com/vladon/TransSans-OP15.git
cd TransSans-OP15
python3 download-font.py
```

Copy `TransSans-VF.ttf` to the primary user's internal storage in `Download` via USB or run `adb push TransSans-VF.ttf /sdcard/Download/`. The installer stops if it cannot find a file matching the [expected SHA-256](SOURCE.md).

1. Install [KsuWebUIStandalone](https://github.com/KOWX712/KsuWebUIStandalone/releases) and grant KsuWebUI root access in Magisk. You can keep using Magisk without installing KernelSU.
2. In Magisk, select **Modules → Install from storage** and choose `TransSans-OP15-Magisk-v0.1.2.zip`. Reboot. Installing the ZIP leaves your current font in place.
3. Tap **Action** on the module card. The WebUI is in Russian. If you see **TransSans активен** (TransSans is active), you're done. The weight slider only changes the preview.
4. If using a Theme Store font, select Default font and close the store. Tap **Применить TransSans** (Apply) → **Продолжить** (Continue). Once the write succeeds, reboot manually, reopen the WebUI and tap **Проверить** (Check).
5. To roll back, tap **Восстановить исходный шрифт** (Restore original font) → **Продолжить**, reboot and verify the result before removing the module. WebUI and ADB share the same backup. Run one at a time.

| Ready to apply | Active after reboot | Diagnostics and weight 700 |
|:---:|:---:|:---:|
| ![Apply TransSans](screenshots/webui-ready.png) | ![TransSans active](screenshots/webui-active.png) | ![Font links, marker and backup](screenshots/webui-diagnostics.png) |

**Device test.** The local v0.1.0 build completed a TransSans → Roboto → TransSans cycle with two reboots on Magisk Alpha 31100 and KsuWebUI 1.0 (48). Both OPlus links returned to stock and then switched to `Customized-Regular.ttf`. We verified the system text, More selection and WebUI after unlocking.

**Verified v0.1.1 font import on a OnePlus 15** (CPH2747, OxygenOS 17.0.2.301 EX01). During an upgrade from v0.1.0 using the public GitHub ZIP, the installer copied the active font from `/data/format_unclear/font/Customized-Regular.ttf`. The copy matched the original TransSans VF byte for byte. After rebooting, we verified both OPlus links, the **More** selection and the WebUI preview at weights 400 and 700. The rollback data remained intact. We tested imports from the previous module and the Download folder only in offline tests.

**Verified upgrade from v0.1.1 to v0.1.2 on a OnePlus 15** (CPH2747, OxygenOS 17.0.2.301(EX01)). We installed the public Magisk ZIP from GitHub over v0.1.1. After rebooting, TransSans remained active, both OPlus links pointed to `Customized-Regular.ttf`, and **More** stayed selected. The WebUI preview worked at weights 400 and 700. SHA-256 checks confirmed that the font and rollback files were unchanged. We did not repeat the full rollback and reinstall cycle on v0.1.2.

## USB ADB

Use macOS or Linux with Bash, curl, Python 3.9+ including lzma and [Android Platform Tools](https://developer.android.com/tools/releases/platform-tools). Connect one USB device, authorize debugging and grant ADB Shell root. Select Default font if using Theme Store, close it and keep the font unchanged during installation. Back up any manually installed custom TTF separately.

```bash
git clone https://github.com/vladon/TransSans-OP15.git
cd TransSans-OP15
bash TransSans-ADB.sh check
python3 download-font.py
bash TransSans-ADB.sh install
```

Run each command separately and stop on error. The downloader retrieves one verified 1.37 MB range from Google's TECNO OTA distribution service. It runs locally and never flashes firmware. Existing fonts must match the pinned hash.

Type `install` to confirm. Check `bash TransSans-ADB.sh status` in a second terminal before typing `reboot` or press Enter to defer. After unlocking, run `bash TransSans-ADB.sh check`. Verify text rendering and the **More** selection in Settings → Display & brightness → Font. The installer changes Customized-Regular.ttf and the System current_typeface setting. It does not register a Theme Store product.

Run check after each OTA. If only the More marker is missing, run install again with the verified TTF and skip reboot. To undo, run `bash TransSans-ADB.sh restore`, confirm with `restore`, then `reboot`. A later font replacement blocks rollback. The setting is restored only if it still carries our marker. Keep .transsans-* backups intact. If an operation fails, inspect status before rebooting. Do not bypass compatibility checks.

Run `python3 test-download.py`, `python3 test-transsans.py` and `python3 test-magisk.py` offline. No phone or proprietary font is needed.
