# TransSans VF 1.04 · source and verification

[Русский](README.md) · [English](README.en.md)

Файл шрифта в репозиторий не включён. Скрипт получает диапазон байтов непосредственно из официального канала распространения Android OTA. Сторонний каталог использовался только для поиска ссылки. Для работы скрипта он не нужен. Скрипт проверяет SHA-256 до распаковки и после извлечения. Смещения относятся только к указанному полному OTA. Если сервер перестанет отдавать диапазон, используйте собственную копию TOS_VF.ttf с тем же хешем под именем TransSans-VF.ttf.

The font is not redistributed here. The downloader requests a single HTTPS byte range from the Google OTA service. [OTAChecker entry 2609](https://otachecker.com/ota/2609/TECNO-LJ6-BP2A.250605.031.A3-301500017-full) identified the package. The downloader has no dependency on that third-party index.

| Item | Value |
|---|---|
| [Google OTA package](https://android.googleapis.com/packages/ota-api/package/bf57d8ade1b39223e976ca9e627f816be458f2bf.zip) | TECNO LJ6-OP, HiOS 16.3.0.150SP06, build 301500017, full OTA |
| File on the source device | /product/fonts/TOS_VF.ttf |
| Payload data start | 5349 + 286669 = 292018 |
| product operation | XZ replacement, destination blocks 76800–77311, 4096 bytes each |
| HTTP range inclusive | 1188666692–1190040283 (1373592 bytes) |
| SHA-256 of compressed operation | `83366948ca1eee4a32c759b2e585f70f784c6aa6159f0ae9fd846faf880ccd10` |
| EROFS data inside the operation | 52 zero-padded raw LZ4 blocks, indices 441–492 |
| Final font | 327740 bytes |
| SHA-256 of TTF | `8022ad5aac9eed227b92ff8052ea90e351442f7348b505bc4f4312fb9ddde16c` |

The product operation starts 928990210 bytes after the payload data start. The compressed digest comes from the OTA manifest. The extracted font was compared byte-for-byte with the reference from 16.3.0.160SP03. This checks the pinned data and font, not the signature of the full OTA. The offsets and small decoder are specific to this package.

Run `python3 download-font.py` on the computer. To verify independently, use `shasum -a 256 TransSans-VF.ttf` on macOS or `sha256sum TransSans-VF.ttf` on Linux. No root or phone is required for this step.

Font copyright as reported by the TTF: © 2025–2026 SHENZHEN TRANSSION HOLDINGS CO., LIMITED. All rights reserved. Use only where permitted. This independent project is not affiliated with TECNO, TRANSSION, OnePlus or Google.

## Medeo · v0.3.0

В разделе «Скачать другие шрифты» WebUI загружает только выбранный TTF из [репозитория авторов](https://github.com/DNFDEVS/medeo-font/tree/v1.1.0/fonts). Файлов Medeo в ZIP нет. Перед предпросмотром WebUI проверяет SHA-256. Для установки нужно отдельно подтвердить применение TTF.

In **Download more fonts**, WebUI downloads only the selected TTF from the [upstream repository](https://github.com/DNFDEVS/medeo-font/tree/v1.1.0/fonts). The module ZIP contains no Medeo files. WebUI checks SHA-256 before previewing. Installation requires separate confirmation.

[Medeo v1.1.0](https://github.com/DNFDEVS/medeo-font/releases/tag/v1.1.0) · [SIL Open Font License 1.1 and credits](https://github.com/DNFDEVS/medeo-font/blob/v1.1.0/OFL.txt)

| Path under fonts/ | SHA-256 |
|---|---|
| `MedeoSans/variable/MedeoSans[opsz,wght].ttf` | `44818dcea11c2ca9216cda7728eb981a6afde84f0cb8d8d0e1dc5fa5f481634d` |

## WebUI · v0.4.0

[Каталог / Catalog](magisk/catalog.json) · [Golos UI VF и лицензия / font and license](fonts/golos-ui)

Для 12 шрифтов каталога зафиксированы URL, размеры и SHA-256. Девять шрифтов поступают из Google Fonts, Medeo Sans из DNF, Golos UI VF из этого репозитория. Для MiSans Latin модуль проверяет и архив Xiaomi, и извлечённый TTF. Публичный ZIP модуля не содержит шрифтов.

The catalog pins the URL, size and SHA-256 for each of the 12 fonts. Nine come from Google Fonts, Medeo Sans from DNF and Golos UI VF from this repository. For MiSans Latin, the module verifies both the Xiaomi archive and the extracted TTF. The public module ZIP contains no fonts.

### OPPO Sans 4.0

[Архив на сайте OPPO / OPPO download page](https://www.coloros.com/article/A00000074/)

| Local import | Bytes | SHA-256 |
|---|---:|---|
| OPPO_Sans_4.0.zip | 16361539 | `412d10fd4ed8447e31eec913a9bd4814816ce9614c12eaae23f77dcb0f54f97d` |
| OPPO Sans 4.0.ttf | 22741096 | `6c7d5864c661516e1f400d9f21e4297f2e2a0719909691e29607cc4ef484a9f4` |
