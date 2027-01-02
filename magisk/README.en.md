# TransSans VF for Magisk · v0.4.1

[简体中文](../README.zh-CN.md)

[Installation and screenshots](../README.en.md#magisk-and-webui) · [Русский](README.md)

Both variants require root, Android 17 (API 37) and user 0.

**Experimental since v0.1.2 · ColorOS 17** — PLK110 / OP60FFL1 only, build `PLK110_17.0.2.301(CN01)`, OTA `PLK110_11.C.86_1860_202611250553`. We compared the CN01 OTA with EX01 and ran offline tests. Installation and rollback on a physical PLK110 remain unverified.

**OxygenOS 17 EX01** — CPH2747 / OP611FL1. We tested the local v0.1.0 build on CPH2747_17.0.2.301(EX01), Magisk Alpha 31100 and KsuWebUI 1.0 (48). The WebUI recognized the ADB installation, restored Roboto and applied TransSans again. After both reboots we checked the OPlus links and font setting. We also verified the More selection visually after reinstalling. The standalone More repair command has only been tested in simulation.

## Magisk updates · v0.4.1

**Tested on a OnePlus 15 running OxygenOS 17** (`CPH2747_17.0.2.301(EX01)`). We installed the v0.4.1 ZIP from GitHub over v0.4.0 through Magisk. **TransSans VF stayed active after reboot** without being reapplied. Magisk automatically fetched `update.json` from GitHub (HTTP 200). The returned version code matched the installed version (`401`).

If you are running v0.4.0 or earlier, install the [v0.4.1 ZIP](https://github.com/vladon/TransSans-OP15/releases/download/v0.4.1/TransSans-OP15-Magisk-v0.4.1.zip) over it in Magisk once and reboot. From v0.4.1, Magisk checks for new releases via `updateJson`. You decide when to install them. You can keep your active font during an upgrade.

## Font catalog in v0.4.0

WebUI downloads Medeo Sans from [DNF](https://github.com/DNFDEVS/medeo-font) and nine more fonts from [Google Fonts](https://github.com/google/fonts). The module checks the file size and SHA-256 against the [catalog](catalog.json) before preview. The ZIP contains no fonts. TransSans VF remains a separate OTA download.

**Xiaomi · MiSans Latin** downloads the [official Xiaomi archive](https://hyperos.mi.com/font/en/download/) (3.48 MB). The module verifies the archive SHA-256, extracts only MiSansLatinVF.ttf with Cyrillic support and verifies the font SHA-256.

| Fonts | Preview weight |
|---|---|
| Medeo Sans, Onest, Inter, Exo 2, Noto Sans, Geologica | 100–900 |
| Rubik | 300–900 |
| Manrope | 200–800 |
| Google Sans, Golos UI VF | 400–700 |
| Xiaomi MiSans Latin | 150–700 (default 330) |
| Titillium Web Regular | 400, no Cyrillic |

The slider reads the selected or active TTF’s `wght` axis and affects only the preview. It is disabled for static fonts.

**Golos UI VF** downloads in one tap without a ParaType account. The [repository](../fonts/golos-ui) hosts the original v2.000 TTF from [ParaType](https://store.paratype.ru/catalog/font/pt/golos-ui/vf). The [SIL OFL 1.1 license](../fonts/golos-ui/OFL.txt) is available below the font list in WebUI.

**OPPO Sans 4.0**. Download the [ZIP from OPPO](https://www.coloros.com/article/A00000074/), keep the archive with its license and select it in WebUI. WebUI checks SHA-256 for both the ZIP and extracted TTF before preview (100–700). If the archive changes or WebView cannot decompress it, extract it manually and select a trusted TTF. Other ZIPs are unsupported.

**HarmonyOS Sans**. Review the [Huawei license](https://github.com/openharmony/global_system_resources/blob/c97a915509a875bd29b820e6edcc8a67f9556ddb/LICENSE_Fonts). The button opens the [file on OpenHarmony](https://github.com/openharmony/global_system_resources/blob/c97a915509a875bd29b820e6edcc8a67f9556ddb/fonts/HarmonyOS_Sans.ttf). Download the TTF in your browser, keep the license and select the file in WebUI (40–900).

**Tested on a OnePlus 15 running OxygenOS 17.** **TransSans VF stayed active** after upgrading from the v0.4.0 test build to the final release through Magisk and rebooting. We downloaded and previewed all 12 catalog fonts in WebUI, installed OPPO Sans 4.0 from its ZIP and verified that it stayed active after reboot.

| 12-font catalog | Preview progress | OPPO Sans after reboot |
|:---:|:---:|:---:|
| ![12-font catalog](../screenshots/v040/en-catalog.png) | ![Preview progress](../screenshots/v040/en-progress.png) | ![OPPO Sans after reboot](../screenshots/v040/en-oppo.png) |

## Installation and recovery

**Download TransSans** retrieves a 1.37 MB [TECNO OTA fragment](../SOURCE.md) from Google over HTTPS using Android curl and Magisk BusyBox. Keep WebUI open. Transient errors trigger up to two retries after 2 and 4 seconds. The module checks SHA-256 before unpacking and again before saving the font. It never flashes firmware. The ZIP contains no font. If a verified copy is active, available in the previous module or saved as `/sdcard/Download/TransSans-VF.ttf`, the installer reuses it.

**Choose TTF or ZIP** opens the Android file picker. Select a trusted TrueType file up to 32 MiB with TrueType outlines (glyf). Collections, WOFF and CFF fonts are unsupported. The file stays on the phone. The preview and checksum checks cannot guarantee Android will render it correctly. A bad font can prevent booting. Switching fonts keeps the original backup. Restore returns to the state before your first installation.

**Active font.** When you reopen WebUI, the sample uses the installed TTF and displays its name from the font metadata. You can remove the original file from Downloads. If you select another TTF and cancel, the preview returns to the active font.

| Font source | TransSans at weight 700 |
|:---:|:---:|
| ![Font source](../screenshots/en-start.png) | ![TransSans at weight 700](../screenshots/en-ready.png) |

| Selected TTF before applying | Active Noto Serif after reopening WebUI |
|:---:|:---:|
| ![Selected TTF before applying](../screenshots/en-selected.png) | ![Active Noto Serif after reopening WebUI](../screenshots/en-active.png) |

**What we tested on a OnePlus 15 CPH2747 running OxygenOS 17.0.2.301(EX01)**

- **v0.4.0 → v0.4.1 via Magisk.** The active TransSans VF file retained its SHA-256 hash. WebUI showed the active font and its preview. We verified that Magisk fetched `update.json` automatically. As v0.4.1 was the latest release, we could not yet test the prompt to install a newer version.
- **Final v0.4.0 release from GitHub.** We installed the final v0.4.0 ZIP through Magisk over the v0.4.0 test build. **TransSans VF stayed active after reboot** without being reapplied. The font’s SHA-256 and rollback data were unchanged. We verified both OPlus links, the More selection, the font name and the WebUI preview at weights 400 and 700.
- **v0.4.0 · catalog and ZIP import.** We upgraded from v0.3.0 to the v0.4.0 test build through Magisk. Medeo Sans stayed active. We downloaded and previewed **all 12 catalog fonts** in WebUI. We then selected the official OPPO Sans 4.0 ZIP, previewed weights 400 and 700 and applied the extracted TTF. After reboot, we verified its SHA-256, both OPlus links, the [More selection](../screenshots/v040/oppo-more.png) and the active OPPO Sans preview in WebUI. Rollback data remained intact.
- **Upgrade to the final v0.3.0 release.** We installed the final v0.3.0 ZIP from GitHub over the v0.3.0 test build using Magisk. **Medeo Sans stayed active after reboot** without needing to be reapplied. We verified the Medeo Sans Regular name and preview in WebUI. Medeo Sans was the only entry under Download more fonts. SHA-256 checksums for the font and rollback data remained unchanged.
- **Medeo Sans installation in v0.3.0.** We installed a test build over v0.2.1 in Magisk. Noto Serif stayed active. We downloaded Medeo Sans in WebUI, previewed it at weights 400 and 700, then applied it. After rebooting, we checked the system UI, the name and sample in WebUI, both OPlus links and the **More** selection. The installed TTF matched the original byte for byte. Rollback data remained intact. After narrowing the catalog to one font, we tested the download and preview again on the phone.
- **Magisk upgrade to v0.2.1.** We used Magisk to install the v0.2.1 release ZIP from GitHub over a v0.2.1 test build. The custom font **Noto Serif remained active after reboot** without having to reapply it. We verified the font name and preview in both the English and Russian versions of WebUI. SHA-256 checksums for the font and rollback data remained unchanged.
- **v0.2.0 from GitHub** — We used the Android picker to select a copy of the phone’s own `NotoSerif-Regular.ttf` and applied it in WebUI. After rebooting, we checked the system text visually, verified both OPlus links and confirmed that **More** was selected.
- **v0.2.0 development build** — We restored Roboto, removed v0.1.2, installed the module without a TTF, then downloaded and applied TransSans in WebUI. After rebooting, we verified both OPlus links, the **More** selection and rollback data. Retry tests used simulated network failures.

**Verified v0.1.1 font import on a OnePlus 15** (CPH2747, OxygenOS 17.0.2.301 EX01). During an upgrade from v0.1.0 using the public GitHub ZIP, the installer copied the active font from `/data/format_unclear/font/Customized-Regular.ttf`. The copy matched the original TransSans VF byte for byte. After rebooting, we verified both OPlus links, the **More** selection and the WebUI preview at weights 400 and 700. The rollback data remained intact. We tested imports from the previous module and the Download folder only in offline tests.

**Verified upgrade from v0.1.1 to v0.1.2 on a OnePlus 15** (CPH2747, OxygenOS 17.0.2.301(EX01)). We installed the public Magisk ZIP from GitHub over v0.1.1. After rebooting, TransSans remained active, both OPlus links pointed to `Customized-Regular.ttf`, and **More** stayed selected. The WebUI preview worked at weights 400 and 700. SHA-256 checks confirmed that the font and rollback files were unchanged. We did not repeat the full rollback and reinstall cycle on v0.1.2.

If the WebUI keeps loading, check the KsuWebUI root grant in Magisk. After granting access, force-stop KsuWebUI and tap **Action** again. The slider changes the preview only.

The module shares `device.sh` and the rollback files with the ADB workflow. Both change `/data/format_unclear/font/Customized-Regular.ttf` and `System.current_typeface`. Disabling or removing the module leaves the font in place. To undo the change, restore in WebUI, reboot and check the result before removing the module.

If WebUI is unavailable, use `bash TransSans-ADB.sh status` and `bash TransSans-ADB.sh restore` from the project root. Inspect the output before rebooting. There is no automatic recovery. If Android fails to start, ADB, root or /data may be inaccessible. Check compatibility after every OTA. A replacement TTF blocks rollback to avoid overwriting a later choice.

## Build and test

Run `python3 build-magisk.py` for the public ZIP without the font. For a personal build, run `python3 download-font.py` and `python3 build-magisk.py --with-font`. Keep the `-private.zip` out of releases. See [font provenance](../SOURCE.md).

Run `python3 test-magisk.py` and `python3 test-transsans.py` for offline checks. To exercise the UI with a mock root bridge, extract the personal ZIP and run `node magisk/test-ui.cjs /path/to/extracted/module` with Playwright and Google Chrome available. The test writes preview.png in that directory.
