# TransSans VF for OnePlus 15

[Русский](https://github.com/vladon/TransSans-OP15/blob/main/README.md) · [OxygenOS 17 research](https://github.com/vladon/TransSans-OP15/blob/main/RESEARCH.en.md) · [Font source and verification](https://github.com/vladon/TransSans-OP15/blob/main/SOURCE.md) · [简体中文](https://github.com/vladon/TransSans-OP15/blob/main/README.zh-CN.md)

Install **TransSans VF 1.04, any of 12 catalog fonts or your own TTF** on a rooted OnePlus 15 from Magisk WebUI. No computer or region change is needed. USB ADB remains available for TransSans. Both methods use the OPlus custom font directory and leave system partitions unchanged.

**Can I do this without root?** We found no supported way to install an arbitrary system-wide TTF on the tested build without root. The [research report](https://github.com/vladon/TransSans-OP15/blob/main/RESEARCH.en.md) explains how Theme Store applies HomeRun, why Settings can highlight Roboto, and what we learned about zFont, QR previews, Shizuku and overlays.

**Discussion** · [XDA Forums in English](https://xdaforums.com/t/root-transsans-vf-from-tecno-pova-7-for-oneplus-15-oxygenos-17-coloros-17.4816061/) · [4PDA in Russian](https://4pda.to/forum/index.php?showtopic=1115315&st=1840#entry146757164)

[Download Magisk ZIP v0.4.1](https://github.com/vladon/TransSans-OP15/releases/download/v0.4.1/TransSans-OP15-Magisk-v0.4.1.zip) · [Install v0.4.1 on your phone](#magisk-and-webui) · [Install via ADB](#usb-adb)

## Magisk updates · v0.4.1

**Tested on a OnePlus 15 running OxygenOS 17** (`CPH2747_17.0.2.301(EX01)`). We installed the v0.4.1 ZIP from GitHub over v0.4.0 through Magisk. **TransSans VF stayed active after reboot** without being reapplied. Magisk automatically fetched `update.json` from GitHub (HTTP 200). The returned version code matched the installed version (`401`).

If you are running v0.4.0 or earlier, install the [v0.4.1 ZIP](https://github.com/vladon/TransSans-OP15/releases/download/v0.4.1/TransSans-OP15-Magisk-v0.4.1.zip) over it in Magisk once and reboot. From v0.4.1, Magisk checks for new releases via `updateJson`. You decide when to install them. You can keep your active font during an upgrade.

## What’s new in v0.4.0

**Tested on a OnePlus 15 running OxygenOS 17.** **TransSans VF stayed active** after upgrading from the v0.4.0 test build to the final release through Magisk and rebooting. We downloaded and previewed all 12 catalog fonts in WebUI, installed OPPO Sans 4.0 from its ZIP and verified that it stayed active after reboot.

| 12-font catalog | Preview progress | OPPO Sans after reboot |
|:---:|:---:|:---:|
| ![12-font catalog](https://github.com/vladon/TransSans-OP15/blob/main/screenshots/v040/en-catalog.png) | ![Preview progress](https://github.com/vladon/TransSans-OP15/blob/main/screenshots/v040/en-progress.png) | ![OPPO Sans after reboot](https://github.com/vladon/TransSans-OP15/blob/main/screenshots/v040/en-oppo.png) |

## Screenshots

| Before · Roboto | After · TransSans VF | After reboot · More |
|:---:|:---:|:---:|
| ![Display settings with Roboto](https://github.com/vladon/TransSans-OP15/blob/main/screenshots/roboto.png) | ![Display settings with TransSans VF](https://github.com/vladon/TransSans-OP15/blob/main/screenshots/transsans.png) | ![More selected in the Font settings after reboot](https://github.com/vladon/TransSans-OP15/blob/main/screenshots/more.png) |

Compare the **Display & brightness** heading and the text under **Adaptive tone** on a OnePlus 15 running OxygenOS 17. Click an image to see it at full size.

## Compatibility

Both methods require root, Android 17 (API 37) and the primary user (0). No region change is required.

**OxygenOS 17** — CPH2747 / OP611FL1. We tested a clean TransSans installation on 17.0.2.301(EX01). Other EX01 / 11.C builds must pass the same device, SELinux, Roboto and XML checks.

**Experimental since v0.1.2 · ColorOS 17** — PLK110 / OP60FFL1 only, build `PLK110_17.0.2.301(CN01)`, OTA `PLK110_11.C.86_1860_202611250553`. We compared the CN01 OTA with EX01 and ran offline tests. Installation and rollback on a physical PLK110 remain unverified.

Before applying the font, tap **Check** in WebUI or `bash TransSans-ADB.sh check`. If the font links are unexpected, select Roboto in Settings if available and check again. Stop if the check fails. After an unsupported OTA, you can still restore an existing backup using the installed module or ADB.

**Back up first.** There is no boot-loop recovery mechanism. Rollback depends on working ADB, root and access to /data. Disabling Magisk modules does not revert the change.

## Magisk and WebUI

[Release and SHA-256](https://github.com/vladon/TransSans-OP15/releases/tag/v0.4.1) · [Build and tests](https://github.com/vladon/TransSans-OP15/blob/main/magisk/README.en.md)

1. Install [KsuWebUIStandalone](https://github.com/KOWX712/KsuWebUIStandalone/releases). In Magisk, choose **Modules → Install from storage**, select `TransSans-OP15-Magisk-v0.4.1.zip` and reboot. Installing the ZIP leaves the active font unchanged.
2. Tap **Action** on the module card. Grant KsuWebUI root access in Magisk. The interface follows the device language (Russian or English, with English as the fallback). Tap **RU** or **EN** to switch. If you use a Theme Store font, select Default font and close the store before continuing.
3. Choose a font source below. Check the preview. The weight slider affects only the sample. Static fonts may show just one weight.
4. Tap **Apply TransSans** or **Apply TTF**, then **Continue**. After a successful write, reboot, open WebUI and tap **Check**. Verify **More** in Font settings.
5. To undo, tap **Restore original font**, confirm, reboot and verify the result before uninstalling. WebUI and ADB share one backup. Run them separately.

**Download more fonts**. Tap a font name. WebUI downloads the selected file, verifies its [size and SHA-256](https://github.com/vladon/TransSans-OP15/blob/main/magisk/catalog.json) and shows a preview. Tap **Cancel selection** to return to the active font. The module ZIP contains no fonts. TransSans from OTA and OPPO Sans ZIP import are separate options.

| Fonts | Preview weight |
|---|---|
| Medeo Sans, Onest, Inter, Exo 2, Noto Sans, Geologica | 100–900 |
| Rubik | 300–900 |
| Manrope | 200–800 |
| Google Sans, Golos UI VF | 400–700 |
| Xiaomi MiSans Latin | 150–700 (default 330) |
| Titillium Web Regular | 400, no Cyrillic |

The weight slider adapts to the selected TTF and affects only the preview. It is hidden for the static Titillium Web font. When you open WebUI, a progress bar shows how much of the active TTF has loaded for preview.

**OPPO Sans 4.0**. Download the [ZIP from OPPO](https://www.coloros.com/article/A00000074/), keep the archive with its license and select it in WebUI. WebUI checks SHA-256 for both the ZIP and extracted TTF before preview (100–700). If the archive changes or WebView cannot decompress it, extract it manually and select a trusted TTF. Other ZIPs are unsupported.

**HarmonyOS Sans**. Review the [Huawei license](https://github.com/openharmony/global_system_resources/blob/c97a915509a875bd29b820e6edcc8a67f9556ddb/LICENSE_Fonts). The button opens the [file on OpenHarmony](https://github.com/openharmony/global_system_resources/blob/c97a915509a875bd29b820e6edcc8a67f9556ddb/fonts/HarmonyOS_Sans.ttf). Download the TTF in your browser, keep the license and select the file in WebUI (40–900).

**Download TransSans** retrieves a 1.37 MB [TECNO OTA fragment](https://github.com/vladon/TransSans-OP15/blob/main/SOURCE.md) from Google over HTTPS using Android curl and Magisk BusyBox. Keep WebUI open. Transient errors trigger up to two retries after 2 and 4 seconds. The module checks SHA-256 before unpacking and again before saving the font. It never flashes firmware. The ZIP contains no font. If a verified copy is active, available in the previous module or saved as `/sdcard/Download/TransSans-VF.ttf`, the installer reuses it.

**Choose TTF or ZIP** opens the Android file picker. Select a trusted TrueType file up to 32 MiB with TrueType outlines (glyf). Collections, WOFF and CFF fonts are unsupported. The file stays on the phone. The preview and checksum checks cannot guarantee Android will render it correctly. A bad font can prevent booting. Switching fonts keeps the original backup. Restore returns to the state before your first installation.

**Active font.** When you reopen WebUI, the sample uses the installed TTF and displays its name from the font metadata. You can remove the original file from Downloads. If you select another TTF and cancel, the preview returns to the active font.

| Font source | TransSans at weight 700 |
|:---:|:---:|
| ![Font source](https://github.com/vladon/TransSans-OP15/blob/main/screenshots/en-start.png) | ![TransSans at weight 700](https://github.com/vladon/TransSans-OP15/blob/main/screenshots/en-ready.png) |

| Selected TTF before applying | Active Noto Serif after reopening WebUI |
|:---:|:---:|
| ![Selected TTF before applying](https://github.com/vladon/TransSans-OP15/blob/main/screenshots/en-selected.png) | ![Active Noto Serif after reopening WebUI](https://github.com/vladon/TransSans-OP15/blob/main/screenshots/en-active.png) |

**What we tested on a OnePlus 15 CPH2747 running OxygenOS 17.0.2.301(EX01)**

- **v0.4.0 → v0.4.1 via Magisk.** The active TransSans VF file retained its SHA-256 hash. WebUI showed the active font and its preview. We verified that Magisk fetched `update.json` automatically. As v0.4.1 was the latest release, we could not yet test the prompt to install a newer version.
- **Final v0.4.0 release from GitHub.** We installed the final v0.4.0 ZIP through Magisk over the v0.4.0 test build. **TransSans VF stayed active after reboot** without being reapplied. The font’s SHA-256 and rollback data were unchanged. We verified both OPlus links, the More selection, the font name and the WebUI preview at weights 400 and 700.
- **v0.4.0 · catalog and ZIP import.** We upgraded from v0.3.0 to the v0.4.0 test build through Magisk. Medeo Sans stayed active. We downloaded and previewed **all 12 catalog fonts** in WebUI. We then selected the official OPPO Sans 4.0 ZIP, previewed weights 400 and 700 and applied the extracted TTF. After reboot, we verified its SHA-256, both OPlus links, the [More selection](https://github.com/vladon/TransSans-OP15/blob/main/screenshots/v040/oppo-more.png) and the active OPPO Sans preview in WebUI. Rollback data remained intact.
- **Upgrade to the final v0.3.0 release.** We installed the final v0.3.0 ZIP from GitHub over the v0.3.0 test build using Magisk. **Medeo Sans stayed active after reboot** without needing to be reapplied. We verified the Medeo Sans Regular name and preview in WebUI. Medeo Sans was the only entry under Download more fonts. SHA-256 checksums for the font and rollback data remained unchanged.
- **Medeo Sans installation in v0.3.0.** We installed a test build over v0.2.1 in Magisk. Noto Serif stayed active. We downloaded Medeo Sans in WebUI, previewed it at weights 400 and 700, then applied it. After rebooting, we checked the system UI, the name and sample in WebUI, both OPlus links and the **More** selection. The installed TTF matched the original byte for byte. Rollback data remained intact. After narrowing the catalog to one font, we tested the download and preview again on the phone.
- **Magisk upgrade to v0.2.1.** We used Magisk to install the v0.2.1 release ZIP from GitHub over a v0.2.1 test build. The custom font **Noto Serif remained active after reboot** without having to reapply it. We verified the font name and preview in both the English and Russian versions of WebUI. SHA-256 checksums for the font and rollback data remained unchanged.
- **v0.2.0 from GitHub** — We used the Android picker to select a copy of the phone’s own `NotoSerif-Regular.ttf` and applied it in WebUI. After rebooting, we checked the system text visually, verified both OPlus links and confirmed that **More** was selected.
- **v0.2.0 development build** — We restored Roboto, removed v0.1.2, installed the module without a TTF, then downloaded and applied TransSans in WebUI. After rebooting, we verified both OPlus links, the **More** selection and rollback data. Retry tests used simulated network failures.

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

## License

The original project code is available under the [MIT License](https://github.com/vladon/TransSans-OP15/blob/main/LICENSE). Fonts retain their respective licenses. [Golos UI VF](https://github.com/vladon/TransSans-OP15/blob/main/fonts/golos-ui/OFL.txt) is distributed under SIL OFL 1.1. See [font sources and verification](https://github.com/vladon/TransSans-OP15/blob/main/SOURCE.md).
