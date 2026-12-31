# TransSans VF for OnePlus 15

[Русский](README.md) · [OxygenOS 17 research](RESEARCH.en.md) · [Font source and verification](SOURCE.md)

Install TransSans VF 1.04 via USB ADB and root. This uses OxygenOS's custom font directory without changing the region, flashing partitions or installing a Magisk module. Script prompts are in Russian. Confirmation words are shown below.

**Can I do this without root?** We found no supported way to install an arbitrary system-wide TTF on the tested build without root. The [research report](RESEARCH.en.md) explains how Theme Store applies HomeRun, why Settings can highlight Roboto, and what we learned about zFont, QR previews, Shizuku and overlays.

**Discussion** · [XDA Forums in English](https://xdaforums.com/t/root-transsans-vf-from-tecno-pova-7-for-oneplus-15-oxygenos-17.4816061/) · [4PDA in Russian](https://4pda.to/forum/index.php?showtopic=1115315&st=1840#entry146757164)

## Screenshots

| Before · Roboto | After · TransSans VF | After reboot · More |
|:---:|:---:|:---:|
| ![Display settings with Roboto](screenshots/roboto.png) | ![Display settings with TransSans VF](screenshots/transsans.png) | ![More selected in the Font settings after reboot](screenshots/more.png) |

Compare the **Display & brightness** heading and the text under **Adaptive tone** on a OnePlus 15 running OxygenOS 17. Click an image to see it at full size.

Test device: CPH2747 / OP611FL1 running OxygenOS 17.0.2.301(EX01), Android 17, user 0. The original installer was tested on this phone. This public version takes an external font. Other builds in the same EX01 / 11.C family must pass the device, SELinux, stock font and XML checks. Other models are unsupported.

**Back up first.** There is no boot-loop recovery mechanism. Rollback depends on working ADB, root and access to /data. Disabling Magisk modules does not revert the change.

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

Offline tests: `python3 test-download.py` and `python3 test-transsans.py`. No phone or proprietary font is needed.
