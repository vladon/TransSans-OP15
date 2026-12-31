# How OxygenOS 17 changes the system font

[Отчёт на русском](RESEARCH.md) · [Installation and recovery](README.en.md) · [TransSans source](SOURCE.md)

**On a OnePlus 15 running OxygenOS 17.0.2.301(EX01), we installed TransSans VF using USB ADB and root without changing the region.** We found no supported way to install an arbitrary system-wide TTF without root on this build. Theme Store could apply a free font from its catalogue. A different version of the store could preview our own theme containing TransSans and list it under Themes. The Fonts list stayed unchanged.

| Goal | Result |
|---|---|
| Apply a catalogue font | HomeRun worked. The active file matched the downloaded font. |
| Install TransSans with [the script](README.en.md) | Both font links changed after reboot. We saw the result in Settings and Brave and tested recovery. |
| Highlight More | `current_typeface` controlled the selection. This did not create a TransSans product in the store. |
| Import a TTF from a file, an APK or zFont | We found no suitable built-in entry point in the versions examined. |
| Open a custom theme via QR | The file downloaded. Preview worked in EXP through a separate ADB launch. We did not apply the theme. |
| Use Shizuku with ADB privileges | Shell lacked access to the OPlus font mechanism. Android also verifies signatures on system font updates. |
| Supply a font through an overlay | An app that opted in accepted the resource in an emulator. Android rejected the overlay targeting the system package. |
| Keep the result across an OTA | We did not run a full OS update cycle. [Check the state after updating](#ota). |

[Active font](#font) · [HomeRun](#homerun) · [Roboto and More](#more) · [Import and zFont](#import) · [Formats](#formats) · [QR and store versions](#qr) · [Preview controls](#preview) · [Shizuku](#shizuku) · [Overlays](#rro) · [OTA and recovery](#ota) · [Evidence](#data)

## Test environment and scope

- **Phone** — OnePlus 15, `CPH2747` / `OP611FL1`, Android 17 (API 37), `CPH2747_17.0.2.301(EX01)`, OTA `CPH2747_11.C.86_1860_202611250543`. Production `user` build, primary user 0, file-based encryption, SELinux Enforcing. The region stayed unchanged.
- **Apps** — Settings 17.0.0, UXDesign 17.0.22 and the built-in Theme Store EU_17.20.8. We temporarily tested EXP_17.22.0 on the same phone. We inspected the other store versions and zFont statically.
- **Privileges** — the phone was already rooted. We used elevated access to inspect private files and the store database. Separate ADB shell checks ran as UID 2000. We did not run Shizuku itself or repeat the experiment on a second, unrooted OnePlus.
- **Limits** — we applied HomeRun and Default font through the store and installed TransSans with the script. For local themes, we only opened previews and revisited the lists. We never started a trial, bought a theme or applied one. TransSans was already active during these tests. Seeing it in the UI could not establish that a theme had installed it.

<a id="font"></a>
## Where TransSans comes from and which file OxygenOS reads

The reference copy of TransSans VF 1.04 came from `/product/fonts/TOS_VF.ttf` on a TECNO POVA 7 Neo (LJ6), HiOS 16.3.0.160SP03, where the family is called `tran-os-sans`. Its variable weight axis spans 100–900. It covers the Russian alphabet, including Ё and ё, and the ₽ sign. The installer does not add a separate italic file.

The [downloader](download-font.py) extracts an identical file from the public TECNO LJ6-OP 16.3.0.150SP06 full OTA on Google's server. It fetches a 1,373,592-byte range, checks the compressed SHA-256, decompresses XZ and reads 52 LZ4 blocks from the EROFS data. The output matched the reference byte for byte. The [offsets and hashes](SOURCE.md) are specific to that package. No TECNO firmware is flashed to the OnePlus. The repository contains no font binary.

| On the test phone | Observation |
|---|---|
| `/data/format_unclear/font/Customized-Regular.ttf` | Active TransSans VF, 327,740 bytes, SHA-256 `8022ad5aac9eed227b92ff8052ea90e351442f7348b505bc4f4312fb9ddde16c` |
| `OplusOSUI-Regular.ttf` and `OplusOSUI-Static-Regular.ttf` in that directory | The default links point to `Roboto-Regular.ttf` and `RobotoStatic-Regular.ttf` in `/system/fonts`. After installation and a reboot, both pointed to `Customized-Regular.ttf`. |
| `cmd font dump` | The base `sans-serif` family still points to Roboto. The `individual-font` family points to the custom TTF. |

For user 0 with file-based encryption, this build uses the directory above. The older `/data/system/font/` path does not apply. The code has separate subdirectories for other users. We only tested the installer for user 0.

During initialization, `OplusFontManager.initFontsForserializeFontMap` calls `OplusFontUtils.initFontUtil`, which checks for the file and calls `checkAndCorrectFlipFontLink`. The `relinkDataFontToTarget` path uses `Font.Builder` and can remove an invalid file. OxygenOS updated the links on boot. The script did not need to retarget them.

`UpdatableFontDir.getSystemFontConfig` calls `UpdatableFontDirExtImpl.apendIndividualFontFamily` (spelling in the code). With FlipFont active, `OplusFontUtils.createCustomizeFontFamily` adds `individual-font`. The `flipTypeface` method substitutes the typeface under specific conditions, including a check on the original typeface. This explains how a font dump can show Roboto while the screen shows TransSans. Apps that bundle their own fonts may look unchanged.

<a id="homerun"></a>
## Control test with the free HomeRun font

We chose HomeRun under Settings → Display & brightness → Font → More. We compared its My Resources card, the store database, the system's record of the applied resource and the actual file. [Four snapshots](research/font-states.json) show that the TransSans file was identical before the download and immediately after the new card appeared. Its hash changed only when HomeRun was applied.

| After download | After applying | After reopening Settings |
|:---:|:---:|:---:|
| ![HomeRun listed in Fonts while Default font is in use](research/screenshots/homerun-listed.png) | ![HomeRun now marked In use](research/screenshots/homerun-active.png) | ![More selected in Settings with HomeRun visible](research/screenshots/homerun-more.png) |

1. **Registration.** After tapping Apply, HomeRun appeared in My Resources → Fonts before we granted media access. Default font was still marked In use. HomeRun had `master_id=4891777`, `type=4` and `downloadStatus=256` in `t_local_theme`.
2. **Download.** We observed `.font/.tmp/4891777_HomeRun.crf.nrdownload` becoming `.font/4891777_HomeRun.crf`. The recorded size was 1,407,290 bytes. The CRF itself was gone by the time we inspected storage, so we could not verify its internal format directly. A `.ctd` descriptor with `resourceType=font` and a `.ctr` file remained. The latter was a regular TrueType font, Home Run Regular 1.000.
3. **Application.** After a temporary media grant, the card showed In use and Unapply. Both `.ctr` and `Customized-Regular.ttf` measured 38,628 bytes and had SHA-256 `85a37f80b173cf4f8fc417acad02c26e26d3c32c06957304b8581f53e62a1f15`. The installed file belonged to the UXDesign UID.
4. **System record.** The `font` module in `/data/theme/applying/resRecord/resRecordConfig` recorded `masterId=4891777`, `resourceType=4`, `sourceType=SKU_SINGLE`, `independentScope=true` and `themeScope=false`. The database field `apply_time` remained zero even while HomeRun was active. That field alone cannot identify the active font.
5. **Recovery.** Selecting Default font removed the custom TTF and restored the Roboto links. HomeRun stayed in the library. We revoked the temporary permissions, restored TransSans with the script and checked it against the saved copy.

**What the code shows.** The store builds `FontConfigInfo` with `applyType=8` and supplies a URI. In UXDesign, `UxThemeService.handleFontUpdate` copies the data into `Customized-Temp.ttf`, removes the previous custom file and renames the temporary file. Themes use a separate `handleThemeApply` path. We reconstructed this sequence from code and file states. We did not trace every interprocess call at runtime.

<a id="more"></a>
## Why Settings can highlight Roboto and how More works

| TransSans active with the original setting | Same font after saving the marker and rebooting |
|:---:|:---:|
| ![Roboto selected](research/screenshots/transsans-default.png) | ![More selected](screenshots/more.png) |

On this phone, `Settings.System.current_typeface` for user 0 controls the selection border. With the original `com.monotype.android.font.system.default.font` value, Settings highlighted Roboto. With `local.transsans.vf` it highlighted More, including after reopening Settings, rebooting and unlocking. We chose `local.transsans.vf` for this project. We left the Secure namespace alone.

There are three independent signals. **The file and links** show what the system can load. **The More border** reflects the selection in Settings. **My Resources cards** reflect the store catalogue. After script installation, the store and the system resource record could still show Default font while `individual-font` matched TransSans. We never edited the database or reused HomeRun's product ID for TransSans.

<a id="import"></a>
## Importing from a file, an app or zFont

### What Settings does

`FontSettingsFragment.onCreateView` builds a list based on language and store availability. The screen uses internal IDs 1 for Roboto, 2 for SysSans-En, 3 for OPSans-En, 5 for Oplus-Serif and 4 for More. Product types and application operations have separate numbering schemes.

`PersonalizationFontUtils.getThemeStoreFontSetIntent` explicitly tries `com.heytap.themestore`, then `com.oplus.themestore`, with a fallback for the basic version. On our OP15, `SET_FONT_INDIVIDUATION` opened `SinglePageCardActivity` in the second package. `SET_FONT` led to `LocalProductListActivity`. We found no way to add a provider of our choice to this list.

Settings includes `FontManager.setNewFormatFont`, which can read a TTF from another APK's `assets/fonts`. The only direct caller we found was `ApplyFontTask`. Two places create this task, `TailuePreferenceController` for a Tai Lue language option and `FontUtils.backToDefaultFont` for restoring the system font. The language option checks for an international **Settings** build, region MM (Myanmar) and one of two predefined packages with an accepted signature. Neither package was installed. Switching Theme Store to EXP does not change this Settings check. Changing the region alone would not qualify a custom APK.

The device has a registered `com.google.android.gms.fonts` provider. With [Downloadable Fonts](https://developer.android.com/develop/ui/views/text-and-emoji/downloadable-fonts), an app requests a font from a provider. We found no provider enumeration to populate the system font list in the Settings screens we inspected. The presence of AndroidX font support elsewhere in the APK does not establish such a feature.

### What we found in zFont

We inspected the [developer's zFont build](https://zfont.app/) `com.htetznaing.zfont2` 3.9.2.5-sideload (96). Its OPPO-related code includes Theme, Dai and Old modes, a Myanmar region notice, references to older Theme Store versions 6.4/6.5 and a path string passed to `PREVIEW_THEME`. These are ways an app can use vendor-specific features. We could not establish which modes are available on the OP15. We did not run the APK or compare the Play build. A direct connection between Dai mode and the specific Settings method remains a hypothesis.

### What EU_17.20.8 accepts

We queried Package Manager for matching components within `com.oplus.themestore` using synthetic URIs. We did not dispatch the actions or send file contents.

| Group in the [230 queries](research/intent-queries.json) | Queries with a match |
|---|---:|
| Six control actions without URI or MIME, including SET_FONT and PREVIEW_THEME | 6 of 6 |
| VIEW with `content` or `file`, eight extensions, eight MIME types and an untyped case | 0 of 144 |
| The same six actions with a CRF or TTF URI | 0 of 72 |
| SEND with one of eight MIME types | 0 of 8 |

The extensions were `crf`, `ctr`, `ttf`, `otf`, `zip`, `font`, `apk` and `theme`. We found no `PREVIEW_FONT` in the EU_17.20.8, EXP_17.22.0 or HeyTap 17.25.0 manifests. The EU `ThemeProvider` is private. The document pickers we traced served web views and feedback. The picker in the product card was limited to images. These checks do not cover every possible explicit intent, internal menu or server-side feature.

<a id="formats"></a>
## How a font package differs from a theme

A local `.theme` is a ZIP archive. Our samples and the code refer to `themeInfo.xml`, `assets`, `picture/res/`, wallpapers, widgets, sounds and nested component archives. Catalogue fonts have a dedicated handler.

| Entry point in Theme Store | What the code does |
|---|---|
| `PREVIEW_THEME` → `ThemeDetailActivity` | The screen receives a path. Local import passes type 0, selecting `ThemeInstaller`. |
| Type 4 product | `FontInstaller` reads `font_info.xml`, `.ttf` files, `preview*` images, `thumbnail*` images and, in a separate branch, `diy.zip`. |
| Saving a font | `FontImportUtils` builds `LocalProductInfo` from product metadata, including the ID, author, version and path. DIY history refers to an existing product. |

We checked direct calls to the installer selection method in `ThemeBaseService` in EU_17.20.8, EXP_17.22.0 and HeyTap 17.25.0. Each version had four calls, one each from `ThemeDetailChildFragment` and `ThemePageFragment` and two branches of `NfcThemeApplyDialog`. All passed type 0 **before reading the archive**. Renaming the file or adding a TTF does not change this argument. In EXP, the downloader chooses a `.crf` name for `appType=4` and `themeType=5`, and `.apk` in another branch. This explains catalogue download names. It does not establish automatic import of an arbitrary installed APK.

The XML parser in all three versions reads `UUID`, `name`, `author`, `version`, `sdkVersion` and `decription` (spelled that way). On the computer, we assembled a separate sample ZIP with metadata, a TTF, three preview images and a thumbnail. We checked XML, versions, CRC and the font hash. That ZIP was never sent to the phone. We could not verify equivalence with a real CRF or compliance with the store's publishing requirements.

**Do catalogue themes include a system font?** We checked [four themes](research/catalog-themes.json) — 3DLineGrey, Golden Letters Font, BrushstrokeFontUX and DecorativeFontUX. Their descriptors listed launcher resources, icons, wallpapers and lock screens. None listed a system font. The launcher and icon archives we inspected contained no font files. We could not establish a separate system font download for any of the four either. The word Font in a title and stylized lettering in an image are weak evidence. For HomeRun we did confirm a separate download as a Fonts product.

<a id="qr"></a>
## Designer tools, QR codes and Theme Store versions

### What the QR code delivers

In [HeyTap Theme Editor 4.11.4 Overseas for macOS](https://openfs.oppomobile.com/open/oop/202609/07/ee78c78aa9a96f9427ba6ab9e0194ec6.zip), `previewByLAN` packages a theme and serves it on the local network. The preview dialog displays a QR code pointing to `/download/{themeID}.theme`. We found no top-level `font` entry or TTF/OTF in the four templates (`12000`, `desktop`, `global`, `blank_widget`). The separate USB mode uses ADB and `com.os_feature.PreviewThemeReceiver`. We found neither that receiver nor the `com.theme.action.preview_theme` action on the OP15 or in the five manifests examined.

The Windows tool FontTestAutoTool 1.0.1.0 includes font metric checks such as UnitsPerEm, Ascender and Descender. We examined available metadata without running the program and found no evidence of transfer to a phone. OPPO's font publishing materials describe designer verification, a TTF, samples, product information and proof of rights. [OPPO Cloud Testing](https://open.oppomobile.com/new/developmentDoc/info?id=11882) offers testing on remote devices. We did not access a restricted designer account or upload TransSans to it.

### What happened on the OnePlus

Using `global.theme` as a model, we built a theme with a nested `font` ZIP containing `font_info.xml` and TransSans VF. The QR link from a local server downloaded the file without ADB. We verified its hash afterwards. Theme Store was absent from all four pages of Open with → Personal. We explicitly opened `PREVIEW_THEME` through App Manager Interceptor. The request's Use root box was off, but App Manager itself displayed a root grant notification at startup. This was not a clean test on an unrooted device.

| Version | Package | Declares all files access | Test |
|---|---|---|---|
| EU_17.20.8 (1720080) | `com.oplus.themestore` | No | Stock OP15 version |
| EXP_17.20.5 (1720053) | `com.oplus.themestore` | Yes | Static only |
| EXP_17.22.0 (1722005) | `com.oplus.themestore` | Yes | Static analysis and temporary update on the OP15 |
| 17.25.0 (1725003) | `com.heytap.themestore` | Yes | Static only |
| 17.26.00beta1 (1726000) | `com.heytap.themestore` | Yes | Static only |

Samples other than the phone's own APK came from third-party catalogues. We verified their signatures with `apksigner`. EXP and EU share signing certificates and the `oplusOverseaRelease` marker. Both HeyTap versions have different signing certificates from EU and carry `heytapChinaRelease`. Older Indian firmware samples included 15.4.5_expt and 15.5.5_expt declaring all files access. EU_17.11.16 lacked it. We could not tie the specific EXP_17.22.0 sample to an Indian firmware release. [Hashes and build markers](research/builds.json) identify the samples.

**EU.** The theme screen requested [all files access](https://developer.android.com/training/data-storage/manage-all-files). The switch was unavailable. The manifest lacks `MANAGE_EXTERNAL_STORAGE`. Temporary access to photos, videos and audio was insufficient even for the [OPPO control theme Lights and Shadow, 3318627](https://openfs.oppomobile.com/open/res/202104/15/2f9aecfe264baebfe59e3e38e5173c0b.zip). A blank screen after denying access tells us little about archive compatibility.

**AppOps.** With permission monitoring enabled, ordinary shell received a `SecurityException`. In a separate test with monitoring temporarily disabled, system UID 1000 reset the operation to `default` within 1–2 ms. Access was already gone by the time both previews opened. The exact cause of the reset is unknown. We restored monitoring and temporary permissions to their original state.

**EXP.** The update affected both profiles. Before testing, we confirmed an available [Android rollback covering the version and app data](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/services/core/java/com/android/server/rollback/README.md). EXP received all files access automatically. Its manifest requested additional privileges including reading contacts and installing packages. A request alone does not establish a grant. We launched EXP previews from ADB shell. Lights and Shadow opened with illustrations. Our first TransSans build displayed a title, description and Currently Not Adapted.

We returned to EU after testing. The active APK hash matched the factory copy. The granted permissions, `current_typeface` and the active TTF hash matched their initial values. One detail changed. Android left the active EU copy in `/data/app` with the `UPDATED_SYSTEM_APP` flag. The original active copy came from `/product`. We did not compare private profile data byte for byte. **Updating Theme Store is outside the TransSans installation procedure** and can affect data and permissions in all profiles.

<a id="preview"></a>
## What Currently Not Adapted meant

On the EXP code path for a local global theme (`IsGlobalTheme=1`), the store compares `EditorVersion` in `themeInfo.xml` with `ro.oplus.theme.version` as strings. The template used `14000` and the OP15 reported `17000`. A mismatch produced `0x1002` (`UnmatchedStatus`). EditorVersion describes the theme format. Lights and Shadow has `IsGlobalTheme=0`. The same message appears elsewhere in the store for other conditions.

| 14000 with TTF | 17000 with the same TTF | 17000 without the font component |
|:---:|:---:|:---:|
| ![Currently Not Adapted](research/screenshots/theme-14000.png) | ![Try for free and Buy with the font](research/screenshots/theme-17000.png) | ![Same buttons without the font](research/screenshots/theme-17000-control.png) |
| Currently Not Adapted | Try for free / Buy | Try for free / Buy |

The first two archives differed only in the version and the `UUID` and `PackageName` identifiers used to keep caches separate. In the third we removed both the `font` component and its declaration and changed the title and description. The text samples in all three galleries were pre-rendered JPEGs made on the computer. **Matching the format version cleared the compatibility check. Including the TTF made no difference to the buttons.**

### What appeared in My Resources

We tested the `ColorOS/ThemeStore/Themes` directory mentioned on slide 39 of the [OPPO designer guide](https://openfs.oppomobile.com/open/oop/202604/15/f5a3e093990a8f35d8e980af7d6aa226.zip). EU showed five themes both before and after copying the file. EXP started with the same file in place and still showed five. We opened and closed the preview without adding a favourite. When we reopened the list, a sixth theme appeared.

| My Resources → Themes | My Resources → Fonts |
|:---:|:---:|
| ![TransSans VF appears as a Global theme](research/screenshots/themes.png) | ![Only Default font and HomeRun are listed](research/screenshots/fonts.png) |

The TransSans card was a Global theme. In My Themes its button said Try me, while adjacent themes showed Apply. Fonts still contained Default font and HomeRun. After rollback to EU we saw five themes and two fonts again. Preview also worked from Download, but we did not check list registration for that directory. We cannot tell whether a particular directory is required, whether a delayed background import occurs or whether the card would survive a reboot.

In `BottomBarHolder`, compatibility and eligibility to apply are separate checks. The latter considers factors including purchase and subscription status. Initial button states can display the same labels. The screen alone does not establish a price, an active offer or a trial duration. **The experiment did not establish that the theme could install a system font.**

<a id="shizuku"></a>
## What Shizuku and Android can do

[Shizuku started through ADB](https://github.com/RikkaApps/Shizuku-API/blob/master/README.md#differences-between-adb-and-root) runs as UID 2000. We checked the privileges of that UID without running the Shizuku app. On the OP15, `test -w` reported no write access to either the OPlus directory or the active TTF. We did not attempt a write.

| Service | Requirement | Shell on the OP15 |
|---|---|---|
| Theme Store `ThemeApplyService` | `oppo.permission.OPPO_COMPONENT_SAFE` (signature) | Permission absent |
| UXDesign `UxThemeService` | `com.oplus.permission.safe.SETTINGS` (signature or privileged) | Permission absent |
| Android `FontManagerService` | `android.permission.UPDATE_FONTS` and validation of the incoming file | Permission granted. Our TTF lacks a trusted update signature. |

Theme Store holds both OPlus permissions. An ordinary runtime permission dialog cannot grant them to a third-party app. Launching the same screen from a different client does not change installer selection inside Theme Store.

Android has a [system font update mechanism](https://source.android.com/docs/core/fonts/custom-font-fallback). The device had seven Google Sans family files and one NotoColorEmoji under `/data/fonts/files`. In `services.jar` the `update` path through `UpdatableFontDir.installFontFile` and `validateFontFile` checks an fs-verity digest and a detached PKCS#7 signature with a trusted certificate. Our SHA-256 identifies matching copies of the font. The Android updater requires a signature.

The `update-family` and `update-fallbacks` paths resolve existing files by PostScript name in `mFontFileInfoMap`. We found no input for a new arbitrary TTF path from Download in those operations. We did not issue commands that modify fonts. Android system font updates, an app choosing its own typeface and the OPlus user font serve different purposes.

<a id="rro"></a>
## Can a custom overlay deliver TransSans?

**On the phone we only inspected state and resources.** Shell held `CHANGE_OVERLAY_PACKAGES`. The local `cmd overlay` help listed root as a requirement for `fabricate`. We found no target resources of type `font` in `android` or `oplus`. None of the eight packages we inspected (those two, System UI, Settings, two launchers, UXDesign and Theme Store) exposed a suitable public `overlayable` group.

Under the [Runtime Resource Overlay (RRO) rules](https://source.android.com/docs/core/runtime/rros#restrict-overlayable-resources), a target without `overlayable` declarations requires a preinstalled system overlay or compatible signing. Permission to enable eligible overlays does not remove that check. The stock `FontNotoSerifSourceOverlay` was disabled. It changes four strings to select existing families and contains no TTF.

User 0 had 251 overlay records. Of the 64 active ones, 61 were APKs on system partitions and three were created by System UI. All 139 Oxygen Customizer entries pointed to `/product/overlay`. Of those, 136 were disabled, two had `STATE_NO_IDMAP` and one had `STATE_MISSING_TARGET`. We did not establish how they were originally installed. Phone overlay state was identical before and after inspection.

**Control in a disposable emulator.** Android 17 API 37, AOSP ARM64 `CE2A.260420.051.A3`, userdebug, SELinux Enforcing, shell UID 2000. Both overlays contained the same TTF and used the same test signing certificate. The test app was signed separately.

1. The app `org.example.fontpreview` allowed replacement of `font/preview` under the `public` policy. The resource started at `@null`. After enabling the overlay, `Resources.getFont` loaded TransSans, [the text rendered](research/screenshots/overlay.png) and the bytes matched the reference SHA-256. Disabling the overlay made the resource unavailable again.
2. Android rejected the overlay targeting `android:string/config_bodyFontFamily` at installation. Package Manager reported different signatures and a missing `android:targetName`. The family stayed `sans-serif` and the file stayed Roboto.

This control tested AOSP. We never installed those test APKs on the OnePlus. Referencing the name `individual-font` found on a phone already using TransSans does not supply the file on a different device.

<a id="ota"></a>
## What the script does and how to check after an OTA

The [device script](device.sh) reproduces the final placement of the file in the OPlus directory. It leaves system partitions, Theme Store and Magisk modules alone. We tested installation and recovery on the phone with the original version. The [public version](TransSans-ADB.sh) takes a separate font file and has offline tests in this repository.

- **Before writing**, the script checks root, model and platform, the `CPH2747_17.*(EX01)` and `CPH2747_11.C.*` branches, API 37, file-based encryption, user 0, boot completion, the directory, SELinux, links, leftover files and visible font module conflicts. It verifies SHA-256 for `/system/fonts/Roboto-Regular.ttf` and `/system/etc/font_fallback.xml`.
- **During installation**, the script checks the TTF in a temporary file in the same directory. TransSans uses owner `1000:1000`, mode `0644` and label `u:object_r:oem_font_data_file:s0`. The script preserves the previous font with a hard link called `.transsans-original` or records its absence with an empty `.transsans-no-original`. It saves the previous setting in `.transsans-typeface`, renames the temporary file into place, verifies the hash again, then sets and reads back the More marker.
- **During recovery**, `restore` stops if it finds a different active TTF or an ambiguous backup state. It restores the previous setting only if the project marker is still active. Legacy installations without a saved setting fall back to the original Default font value. File recovery does not restore the Theme Store catalogue.

**After an OTA**, the file in `/data` may survive. We cannot predict font persistence or root availability for a particular update. Wait for boot to complete, unlock the phone, verify ADB and root access, then run these read-only checks in the project directory.

```sh
bash TransSans-ADB.sh status
bash TransSans-ADB.sh check
```

| Check result | Next step |
|---|---|
| Both links point to TransSans and the hash, permissions, label, backup record and More pass | Confirm the appearance of text. No reinstall is needed. |
| File and links pass, only the More marker was reset | Repeating `install` repairs the marker without rewriting the TTF or rebooting. |
| The check says installation **can proceed** | This is a pre-install compatibility result. Review `status` and follow the [guide](README.en.md) if the font is absent. |
| Roboto or XML hash, link structure or backup state changed | Stop and investigate. Keep the `.transsans-*` files intact. |

Build numbers can change within the checked branch. **New hashes are never accepted automatically.** A readable TTF and well-formed XML do not guarantee the same family selection, link targets or OPlus behaviour. Before allowing new hashes, compare the files with the stock firmware and verify the configuration, boot and recovery path. Even a match on both known hashes does not verify all the updated OS code.

> **There is no automatic recovery from a boot failure.** Recovery requires working ADB, `su` and access to `/data`. Disabling Magisk modules alone will not remove the file. Make a separate backup of important data before installing.

<a id="data"></a>
## How to check the findings

With one connected device and USB debugging already authorized, the following ordinary ADB commands read state without `su`. File access and output format depend on the firmware.

```sh
adb shell id
adb shell getprop ro.build.display.id
adb shell getprop ro.build.version.ota
adb shell getprop ro.oplus.theme.version
adb shell settings --user 0 get system current_typeface
adb shell cmd font dump
adb shell readlink /data/format_unclear/font/OplusOSUI-Regular.ttf
adb shell readlink /data/format_unclear/font/OplusOSUI-Static-Regular.ttf
adb shell sha256sum /data/format_unclear/font/Customized-Regular.ttf
```

A read error leaves file contents unknown. Compare the results with text in an app that uses the system typeface. Remove device identifiers and personal data before sharing diagnostic output.

- [Versions, SHA-256 and manifest findings](research/builds.json) — five store builds and hashes of other components. The `manage_storage` field records a manifest declaration.
- [All Package Manager queries](research/intent-queries.json) — action, URI, MIME type and resolved components. The synthetic URIs contain no user data.
- [Inventory of four catalogue themes](research/catalog-themes.json) — product IDs, components and entry counts for the nested archives inspected.
- [Experiment screenshots](research/screenshots/) and [before and after installation](README.en.md#screenshots). Analysis tools included `aapt2`, `apksigner`, `dexdump` and apktool 3.0.3. Method names and behaviour refer to the versions listed here.

[OPPO's catalogue help](https://support.oppo.com/eg-en/answer/?aid=neu7664) provides context for My Resources. Our OxygenOS conclusions are based on the experiments above. A different model, region, store version or firmware needs fresh verification.
