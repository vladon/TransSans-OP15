# TransSans VF · 一加 15

[Русский](README.md) · [English](README.en.md) · [下载 Magisk 模块 v0.4.1](https://github.com/vladon/TransSans-OP15/releases/download/v0.4.1/TransSans-OP15-Magisk-v0.4.1.zip)

在已获取 root 权限的一加 15 上，通过 Magisk 和 WebUI 更换系统字体。可下载 TransSans VF、从字体目录中选择 12 款字体，或导入自己的 TTF 文件。无需电脑，也无需更改地区。模块使用 OPlus 的自定义字体目录，不修改系统分区。

## 兼容性

需要 Android 17（API 37）、root 权限和主用户（用户 0）。

| 机型 | 系统版本 | 验证情况 |
|---|---|---|
| 国行 PLK110 / OP60FFL1 | ColorOS 17，仅 `PLK110_17.0.2.301(CN01)`，OTA 标识 `PLK110_11.C.86_1860_202611250553` | **实验性支持**。已分析 OTA 并完成本地模拟测试，尚未在国行真机上验证安装和恢复 |
| CPH2747 / OP611FL1 | OxygenOS 17，实测 `CPH2747_17.0.2.301(EX01)` | 已在真机上验证从 v0.4.0 升级到 v0.4.1 |

> **请先备份数据。** 损坏的字体可能导致手机无法启动。模块不会自动回滚，停用或卸载模块也不会恢复原字体。请保留可用的 ADB 调试授权、root 权限和对 `/data` 的访问权限。设备检查失败时请停止操作。

## 安装和更新

1. 安装 [KsuWebUIStandalone](https://github.com/KOWX712/KsuWebUIStandalone/releases)。下载本项目发布页中的 `TransSans-OP15-Magisk-v0.4.1.zip`，不要选择 GitHub 自动生成的源码压缩包。
2. 在 Magisk 的「模块」页面选择「从本地安装」，选中模块 ZIP 并重启。如果已安装 v0.4.0 或更早版本，请手动覆盖安装一次。从 v0.4.1 起，Magisk 可通过 `updateJson` 检查新版本，由你确认安装。
3. 在模块卡片上点击「操作」（Action），为 KsuWebUI 授予 root 权限。WebUI 支持英语和俄语，中文系统默认显示英语。使用主题商店字体的用户请先切换到默认字体并关闭主题商店。
4. 点击 **Check** 检查兼容性。若提示字体链接异常，请在系统设置中选择 Roboto（如果有此选项）后重试。如果升级后原来的字体仍然生效，无需重新应用。
5. 选择字体，检查预览，再点击 **Apply TransSans** 或 **Apply TTF**，选择 **Continue**。写入成功后重启手机，再打开 WebUI 检查。系统设置的字体页面应选中 **More**。

## 选择字体

| WebUI 选项 | 用法 |
|---|---|
| Download TransSans | 从 Google 服务器下载约 1.37 MB 的 TECNO OTA 片段，在手机上提取并校验字体。不会刷入 TECNO 固件 |
| Download more fonts | 点选字体即可下载、校验 SHA-256 并预览。模块 ZIP 不包含字体文件 |
| Choose TTF or ZIP | 选择可信的 TTF 文件，最大 32 MiB，须含 TrueType 的 glyf 轮廓。不支持 TTC、WOFF 或 CFF |
| OPPO Sans 4.0 | 从 [OPPO 官网](https://www.coloros.com/article/A00000074/)下载并保留含许可协议的 ZIP，在 WebUI 选择原始 ZIP 即可自动提取。其他 ZIP 不受支持 |
| HarmonyOS Sans | 阅读 [华为许可协议](https://github.com/openharmony/global_system_resources/blob/master/LICENSE_Fonts)，从 [OpenHarmony](https://github.com/openharmony/global_system_resources/blob/master/fonts/HarmonyOS_Sans.ttf) 下载 TTF，保留许可协议并手动导入 |

目录中的 12 款字体包括 Medeo Sans、Onest、Inter、Rubik、Manrope、Exo 2、Noto Sans、Google Sans、Geologica、Titillium Web、MiSans Latin 和 Golos UI VF。部分字体没有中文字形，请先检查常用文字的显示效果。字重滑块仅影响预览。点击 **Cancel selection** 即可返回当前字体的预览。

| 字体目录 | 加载进度 | 重启后生效的 OPPO Sans |
|:---:|:---:|:---:|
| ![字体目录](screenshots/v040/en-catalog.png) | ![加载进度](screenshots/v040/en-progress.png) | ![OPPO Sans](screenshots/v040/en-oppo.png) |

## 恢复原字体

在卸载模块前，点击 **Restore original font** 并确认，重启后检查结果。模块会恢复第一次替换前的状态。请保留 `.transsans-*` 备份文件。不要同时运行 WebUI 和 ADB 脚本。系统 OTA 更新后请先执行检查。

## 使用电脑安装 TransSans

在 macOS 或 Linux 上准备 Bash、curl、支持 lzma 的 Python 3.9+ 和 [Android Platform Tools](https://developer.android.com/tools/releases/platform-tools)。只连接一台手机，允许 USB 调试并为 ADB Shell 授予 root 权限。请逐条运行以下命令，遇到错误立即停止。

```bash
git clone https://github.com/vladon/TransSans-OP15.git
cd TransSans-OP15
bash TransSans-ADB.sh check
python3 download-font.py
bash TransSans-ADB.sh install
```

按提示输入 `install` 确认。重启前可运行 `bash TransSans-ADB.sh status` 检查状态。恢复时运行 `bash TransSans-ADB.sh restore`，按提示确认并重启。

## 真机测试与反馈

**已在搭载 OxygenOS 17 的一加 15 真机上验证**（`CPH2747_17.0.2.301(EX01)`）。通过 Magisk 将 GitHub 发布的 v0.4.1 覆盖安装到 v0.4.0，**重启后 TransSans VF 仍然生效**，无需重新应用。Magisk 自动从 GitHub 获取了 `update.json`（HTTP 200），返回的版本代码与已安装版本一致（`401`）。

升级前后字体文件的 SHA-256 保持不变，WebUI 正确显示了当前字体及其预览。测试时 v0.4.1 是最新版本，因此尚未验证新版本的安装提示。

在 v0.4.0 中，我们还验证了目录中全部 12 款字体的下载和预览功能、从 ZIP 安装 OPPO Sans 4.0，以及覆盖安装正式版后 TransSans VF 仍然生效。

如果你使用国行 PLK110，欢迎在 [GitHub Issues](https://github.com/vladon/TransSans-OP15/issues) 反馈机型、完整系统版本、模块版本、脱敏后的检查结果和重启后的表现。请勿公开设备序列号或个人信息。

## 许可证

本项目的原创代码采用 [MIT 许可证](LICENSE)。各字体遵循各自的许可协议。[Golos UI VF](fonts/golos-ui/OFL.txt) 采用 SIL OFL 1.1。详见[字体来源和校验信息](SOURCE.md)。
